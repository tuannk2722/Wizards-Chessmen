import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import validator from 'gltf-validator'

export const hash = bytes => createHash('sha256').update(bytes).digest('hex')

export function checkKingMotion(bytes, report, tier, counts, lock) {
  const sha = hash(bytes)
  assert.equal(sha, report.sha256)
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  if (Number(tier) === 20) {
    assert.equal(lock?.level, 20, 'Missing King 20k approval')
    assert.equal(sha, lock.sha256['motion.glb'], 'King 20k differs from approval')
    assert.deepEqual(counts, { ...lock.triangles, ...lock.props })
    assert.equal(doc.meshes.length, Object.keys(counts).length)
    const actual = Object.fromEntries(doc.meshes.map(mesh => [
      mesh.name, mesh.primitives.reduce((n, p) => n + doc.accessors[p.indices].count / 3, 0)
    ]))
    assert.deepEqual(actual, counts)
  }
  return doc
}

export function checkManifest(manifest, config, name) {
  assert.match(name, /^[a-z][a-z0-9-]*$/)
  assert.equal(manifest.assetId, name)
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.status, 'draft')
  assert.deepEqual([manifest.unit, manifest.upAxis, manifest.forwardAxis], ['m', 'Y', '+Z'])
  assert.equal(hash(config), manifest.configSha256, 'Rebuild after editing character.json')
  const spec = JSON.parse(config)
  assert.equal(spec.id, name)
  assert.equal(manifest.defaultPose, spec.defaultPose)
  assert.ok(Object.hasOwn(spec.poses, manifest.defaultPose))
  const props = Object.values(spec.poses).map(p => p.prop).filter(Boolean)
  assert.deepEqual(Object.keys(manifest.props).sort(), [...new Set(props)].sort())
  assert.deepEqual(manifest.poses.map(p => p.id), Object.keys(spec.poses))
  if (name === 'queen') {
    assert.equal(manifest.geometry, '1565ad793f97616da4883efccf4e59390253055c7599c081e55ef685e488f779')
  }
  for (const pose of manifest.poses) {
    if (name === 'queen') {
      assert.equal(pose.geometry, manifest.geometry)
      const seated = Boolean(spec.poses[pose.id]?.prop)
      assert.deepEqual(Object.keys(pose.layers).sort(), [...Object.keys(spec.parts), ...(seated ? ['ThroneMesh'] : [])].sort())
      for (const part of Object.keys(spec.parts)) assert.equal(pose.nodes[part], spec.root)
      assert.deepEqual(Object.keys(pose.textures), seated ? ['ThroneMesh'] : [])
    }
    assert.match(pose.id, /^[a-z][a-z0-9-]*$/)
    assert.equal(pose.model, pose.id + '.glb')
    assert.equal(pose.nodes[spec.root], null)
    assert.equal(pose.triangles, spec.poses[pose.id].triangles)
    assert.ok(pose.maxCornerErrorMm <= 0.0001)
  }
}

export async function checkModel(bytes, pose) {
  assert.equal(hash(bytes), pose.sha256, 'Wrong GLB hash')
  const result = await validator.validateBytes(bytes, { uri: pose.model })
  const { numErrors, numWarnings, messages } = result.issues
  assert.equal(numErrors + numWarnings, 0, JSON.stringify(messages))
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  assert.ok(!gltf.animations && !gltf.skins && !gltf.cameras)
  assert.ok((gltf.images ?? []).every(image => image.bufferView != null && !image.uri))
  const start = 28 + bytes.readUInt32LE(12)
  const parents = Object.fromEntries(gltf.nodes.map(n => [n.name, null]))
  assert.equal(Object.keys(parents).length, gltf.nodes.length)
  let count = 0
  const meshes = []
  for (const node of gltf.nodes) {
    for (const id of node.children ?? []) parents[gltf.nodes[id].name] = node.name
    if (node.mesh == null) continue
    meshes.push(node.name)
    for (const p of gltf.meshes[node.mesh].primitives) {
      assert.equal(p.mode ?? 4, 4)
      assert.ok(!p.targets && 'NORMAL' in p.attributes)
      count += gltf.accessors[p.indices].count / 3
      if (pose.geometry && !Object.hasOwn(pose.textures, node.name)) {
        assert.equal(gltf.materials[p.material].normalTexture, undefined)
        continue
      }
      assert.ok(gltf.materials[p.material].normalTexture)
      const texture = gltf.textures[gltf.materials[p.material].normalTexture.index]
      const view = gltf.bufferViews[gltf.images[texture.source].bufferView]
      const offset = start + (view.byteOffset ?? 0)
      assert.equal(hash(bytes.subarray(offset, offset + view.byteLength)), pose.textures[node.name])
      for (const key of ['NORMAL', 'TANGENT', 'TEXCOORD_0']) assert.ok(key in p.attributes)
    }
  }
  assert.deepEqual(parents, pose.nodes)
  assert.deepEqual(meshes.sort(), Object.keys(pose.layers).sort())
  assert.equal(count, pose.triangles)
  return { validator: result.validatorVersion, ...result.issues, triangles: count, bytes: bytes.length }
}
