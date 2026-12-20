import assert from 'node:assert/strict'
import { hash } from '../scripts/contract.mjs'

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
