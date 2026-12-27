import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import validator from 'gltf-validator'
import { hash, verifyApproval } from '../scripts/contract.mjs'

export function checkQueenAnimation(gltf, lod, layers) {
  const skinned = gltf.nodes.filter((node) => node.skin != null)
  assert.equal(skinned.length, 8)
  assert.deepEqual(skinned.map((node) => node.name).sort(), Object.keys(layers).sort(), 'Wrong Queen layers')
  assert.equal(gltf.skins.length, 1)
  assert.ok(skinned.every((node) => node.skin === 0), 'Detached Queen layer')
  assert.equal(gltf.skins[0].joints.length, 62)
  assert.equal(gltf.animations.length, 1)
  if (lod === '20')
    assert.ok(gltf.materials.some((m) => m.name === 'QueenIvory' && m.normalTexture), 'Missing 20k normals')
}

// Check the two approved exports sequentially. Only keep sample digests for comparison.
export async function* studyLevels(study, expectedChannels) {
  const dir = '../validation/latest/queen-' + study + '/'
  const lock = JSON.parse(await readFile('../assets/characters/queen/studies.json'))
  const runtime = JSON.parse(await readFile('../assets/characters/queen/runtime-3b5.json'))
  const source = hash(await readFile('../assets/characters/queen/model.blend'))
  assert.equal(hash(await readFile(dir + 'normal.png')), runtime.sha256['normal.png'])
  let reference
  for (const lod of ['20', 'Master']) {
    const stem = lod + '-' + study
    const bytes = await readFile(dir + stem + '.glb')
    const info = JSON.parse(await readFile(dir + stem + '.json'))
    verifyApproval(bytes, lock[stem + '.glb'], 'queen-' + study + '/' + stem + '.glb')
    assert.equal(info.sha, hash(bytes), stem + ' stale report')
    assert.equal(info.source, source)
    const { issues } = await validator.validateBytes(bytes)
    assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 3)))
    const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
    checkQueenAnimation(gltf, lod, runtime.triangles)
    const tracks = samples(bytes, gltf)
    assert.equal(Object.keys(tracks).length, expectedChannels)
    if (reference) {
      assert.deepEqual(info.clips, reference.clips)
      assert.deepEqual(tracks, reference.tracks)
    } else reference = { clips: info.clips, tracks }
    const summary = { sha: info.sha, bytes: bytes.length, channels: expectedChannels }
    yield { lod, info, gltf, tracks, summary, warnings: issues.numWarnings }
  }
}

export function samples(bytes, gltf) {
  const length = bytes.readUInt32LE(12)
  const d = gltf ?? JSON.parse(bytes.subarray(20, 20 + length))
  const animation = d.animations[0]
  function digest(index) {
    const a = d.accessors[index],
      v = d.bufferViews[a.bufferView]
    const offset = 28 + length + (v.byteOffset || 0) + (a.byteOffset || 0)
    assert.equal(a.componentType, 5126)
    assert.ok(!v.byteStride)
    return hash(bytes.subarray(offset, offset + 4 * a.count * { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type]))
  }
  const tracks = Object.fromEntries(
    animation.channels.map(({ target, sampler }) => {
      const { input, output } = animation.samplers[sampler]
      return [d.nodes[target.node].name + '/' + target.path, [digest(input), digest(output)]]
    }),
  )
  assert.equal(Object.keys(tracks).length, animation.channels.length, 'Duplicate animation target')
  return tracks
}
