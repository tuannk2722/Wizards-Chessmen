import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { hash } from '../scripts/contract.mjs'

export async function checkStudy(study, lod) {
  const stem = lod + '-' + study
  const dir = '../validation/latest/queen-' + study + '/'
  const lock = JSON.parse(await readFile('../assets/characters/queen/studies.json'))
  const bytes = await readFile(dir + stem + '.glb')
  const info = JSON.parse(await readFile(dir + stem + '.json'))
  assert.equal(hash(bytes), lock[stem + '.glb'], stem + ' differs from approval')
  assert.equal(info.sha, lock[stem + '.glb'], stem + ' stale report')
  assert.equal(info.source, hash(await readFile('../assets/characters/queen/model.blend')))
  const runtime = JSON.parse(await readFile('../assets/characters/queen/runtime.json'))
  if (lod === '20') assert.equal(hash(await readFile(dir + 'normal.png')), runtime.sha256['normal.png'])
  return { bytes, info }
}

export function samples(bytes) {
  const length = bytes.readUInt32LE(12)
  const d = JSON.parse(bytes.subarray(20, 20 + length))
  const animation = d.animations[0]
  function digest(index) {
    const a = d.accessors[index],
      v = d.bufferViews[a.bufferView]
    const offset = 28 + length + (v.byteOffset || 0) + (a.byteOffset || 0)
    assert.equal(a.componentType, 5126)
    assert.ok(!v.byteStride)
    return hash(bytes.subarray(offset, offset + 4 * a.count * { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type]))
  }
  return Object.fromEntries(
    animation.channels.map(({ target, sampler }) => {
      const { input, output } = animation.samplers[sampler]
      return [d.nodes[target.node].name + '/' + target.path, [digest(input), digest(output)]]
    }),
  )
}
