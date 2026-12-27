import assert from 'node:assert/strict'
import { gzipSync, gunzipSync } from 'node:zlib'
import { AnimationClip, NumberKeyframeTrack, QuaternionKeyframeTrack, VectorKeyframeTrack, InterpolateDiscrete } from 'three'

// Blender stores the sampler accessors and views as a suffix. Enforce this
// explicitly so an exporter change cannot leave animation payload in the model.
export function model({ doc, view }) {
  const d = structuredClone(doc)
  const [animation] = d.animations
  assert.equal(d.animations.length, 1)
  delete d.animations
  delete d.scenes[0].name
  const ids = [...new Set(animation.samplers.flatMap(s => [s.input, s.output]))]
  const views = ids.map(i => d.accessors[i].bufferView)
  assert.equal(d.accessors.length - Math.min(...ids), ids.length)
  assert.equal(d.bufferViews.length - Math.min(...views), new Set(views).size)
  d.accessors.length = Math.min(...ids)
  d.bufferViews.length = Math.min(...views)
  const length = d.buffers[0].byteLength = doc.bufferViews[d.bufferViews.length].byteOffset
  const data = Buffer.alloc(length)
  d.bufferViews.forEach((v, i) => view(i).copy(data, v.byteOffset ?? 0))
  const json = Buffer.from(JSON.stringify(d))
  const padded = (json.length + 3) & ~3
  const result = Buffer.alloc(28 + padded + length, 32)
  for (const [offset, value] of [[0, 0x46546c67], [4, 2], [8, result.length], [12, padded],
    [16, 0x4e4f534a], [20 + padded, length], [24 + padded, 0x004e4942]]) result.writeUInt32LE(value, offset)
  json.copy(result, 20)
  data.copy(result, 28 + padded)
  return result
}

const types = {
  translation: [VectorKeyframeTrack, 'position'],
  rotation: [QuaternionKeyframeTrack, 'quaternion'],
  scale: [VectorKeyframeTrack, 'scale'],
  weights: [NumberKeyframeTrack, 'morphTargetInfluences'],
}
export function extract({ doc, view }, name, first, last) {
  const [animation] = doc.animations
  function floats(i) {
    const acc = doc.accessors[i], v = view(acc.bufferView)
    assert.ok(acc.componentType === 5126 && !acc.byteOffset && !acc.sparse && !doc.bufferViews[acc.bufferView].byteStride)
    return new Float32Array(v.buffer, v.byteOffset, v.length / 4)
  }
  const duration = (last - first) / 30
  const tracks = animation.channels.map(({ target, sampler }) => {
    const [Track, property] = types[target.path]
    const s = animation.samplers[sampler]
    const times = floats(s.input), values = floats(s.output)
    const width = values.length / times.length
    assert.ok(Number.isInteger(width))
    const key = doc.nodes[target.node].name + '.' + property
    if (s.interpolation === 'STEP') {
      assert.equal(times.length, 2)
      assert.ok(times[0] === 0 && times[1] >= Math.fround(last / 30))
      if (times[1] === Math.fround(last / 30)) return new Track(key, [0, duration], values, InterpolateDiscrete)
      return new Track(key, [0], values.slice(0, width), InterpolateDiscrete)
    }
    assert.equal(s.interpolation, 'LINEAR')
    // A complete 4D walk can have a two-key linear morph track.
    if (times.length === 2 && first === 0 && times[0] === 0 && times[1] === duration) {
      return new Track(key, times, values)
    }
    assert.ok(times.length > last && times.every((v, f) => Math.abs(v * 30 - f) < 0.0001))
    const shifted = times.slice(first, last + 1).map((_, i) => i / 30)
    return new Track(key, shifted, values.slice(first * width, (last + 1) * width))
  })
  assert.equal(new Set(tracks.map(t => t.name)).size, tracks.length)
  const clip = new AnimationClip(name, duration, tracks).optimize()
  assert.ok(clip.validate())
  const json = AnimationClip.toJSON(clip)
  delete json.uuid
  const bytes = gzipSync(JSON.stringify(json), { level: 9 })
  // Sample the packed clip after optimization, including constant and morph tracks.
  const restored = AnimationClip.parse(JSON.parse(gunzipSync(bytes)))
  assert.equal(restored.duration, duration)
  assert.equal(restored.tracks.length, animation.channels.length)
  let error = 0
  for (const [i, track] of restored.tracks.entries()) {
    const { sampler } = animation.channels[i]
    const s = animation.samplers[sampler]
    const values = floats(s.output)
    const sample = track.createInterpolant()
    const times = floats(s.input)
    const linear = times.length === 2 && s.interpolation === 'LINEAR'
    const width = track.getValueSize()
    assert.equal(values.length, width * floats(s.input).length)
    for (let f = first; f <= last; f++) {
      const actual = sample.evaluate(Math.fround((f - first) / 30))
      const start = s.interpolation === 'STEP' ? (Math.fround(f / 30) === times[1] ? width : 0) : f * width
      for (let j = 0; j < width; j++) {
        const expected = linear ? values[j] + (values[j + width] - values[j]) * f / last : values[start + j]
        error = Math.max(error, Math.abs(actual[j] - expected))
      }
    }
  }
  console.log(name, 'max sample delta', error)
  assert.ok(error <= 1e-6)
  return bytes
}
