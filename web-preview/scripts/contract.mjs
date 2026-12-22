import assert from 'node:assert/strict'
import { hash, verifyApproval } from './glb.mjs'
import { readdir, readFile } from 'node:fs/promises'
import validator from 'gltf-validator'

export { hash, verifyApproval }

const schema = JSON.parse(await readFile(new URL('../../assets/characters/character.schema.json', import.meta.url)))

export function checkKingMotion(bytes, report, tier, counts, lock) {
  const sha = hash(bytes)
  assert.equal(sha, report.sha256)
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  if (Number(tier) === 20) {
    assert.equal(lock?.level, 20, 'Missing King 20k approval')
    verifyApproval(bytes, lock.sha256['motion.glb'], 'king-4d/20/motion.glb')
    assert.deepEqual(counts, { ...lock.triangles, ...lock.props })
    assert.equal(doc.meshes.length, Object.keys(counts).length)
    const actual = Object.fromEntries(doc.meshes.map(mesh => [
      mesh.name, mesh.primitives.reduce((n, p) => n + doc.accessors[p.indices].count / 3, 0)
    ]))
    assert.deepEqual(actual, counts)
  }
  return doc
}

export function character(config, name) {
  const data = JSON.parse(config)
  assert.equal(data.schemaVersion, schema.properties.schemaVersion.const)
  assert.match(name, new RegExp(schema.properties.id.pattern))
  assert.equal(data.id, name)
  assert.deepEqual(Object.keys(data).sort(), [...schema.required].sort())
  for (const key of ['family', 'label', 'root', 'source']) assert.ok(typeof data[key] === 'string' && data[key].trim())
  assert.match(data.source, new RegExp(schema.properties.source.pattern))
  assert.equal(Object.getPrototypeOf(data.extensions), Object.prototype)
  for (const key of Object.keys(data.extensions)) assert.ok(!Object.hasOwn(data, key))
  const layers = Object.entries(data.collections)
  assert.ok(layers.length && layers.every(([k, v]) => /^COL_\w+$/.test(k) && Array.isArray(v) && v.length && v.every(n => typeof n === 'string' && n.trim())))
  const names = Object.values(data.collections).flat()
  assert.equal(new Set(names).size, names.length)
  if (name === 'queen') {
    const queen = schema.then.properties
    const ext = data.extensions
    assert.equal(data.source, queen.source.const)
    assert.deepEqual(Object.keys(ext).sort(), [...queen.extensions.required].sort())
    const rules = queen.extensions.properties
    assert.equal(ext.anatomy, rules.anatomy.const)
    assert.ok(typeof ext.version === 'string' && ext.version.trim())
    assert.ok(rules.defaultPose.enum.includes(ext.defaultPose))
    assert.deepEqual(Object.keys(ext.poses).sort(), [...rules.poses.required].sort())
    for (const key of ['referencePoses', 'referenceParts']) {
      for (const part of rules[key].required) assert.ok(Object.hasOwn(ext[key], part))
    }
    assert.deepEqual(Object.keys(ext.parts).sort(), names.sort())
    assert.ok(Object.values(ext.parts).every(label => typeof label === 'string' && label.trim()))
  }
  return { ...data, ...data.extensions }
}

export function checkManifest(manifest, config, name) {
  assert.match(name, /^[a-z][a-z0-9-]*$/)
  assert.equal(manifest.assetId, name)
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.status, 'draft')
  assert.deepEqual([manifest.unit, manifest.upAxis, manifest.forwardAxis], ['m', 'Y', '+Z'])
  assert.equal(hash(config), manifest.configSha256, 'Rebuild after editing character.json')
  const spec = character(config, name)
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

export async function checkSculpt(expected) {
  const root = new URL('../../blender/characters/queen/', import.meta.url)
  const names = (await readdir(root)).filter(n => n === 'standing.py' || /^front_.*\.py$/.test(n))
  const actual = {}
  for (const name of names) actual[name] = hash(await readFile(new URL(name, root)))
  assert.deepEqual(actual, expected, 'Rebuild after changes to Front')
}
