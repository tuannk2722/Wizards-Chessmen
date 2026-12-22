// QA only. Extract the approved 5D models once, then package independent Three.js tracks.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { gzipSync, gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { AnimationClip, NumberKeyframeTrack, QuaternionKeyframeTrack, VectorKeyframeTrack, InterpolateDiscrete } from 'three'
import validator from 'gltf-validator'
import { hash, unpack } from './glb.mjs'

const web = new URL('../', import.meta.url)
const out = new URL('../artifacts/step0/clips/', web)
const pins = {
  'join/queen': 'db32968409ce315382872cff7685b68b654c5903f6872cffe7e82c0bbcd85c02',
  'join/king': 'ef328e454b93b5dfe72df0388582067da872568eea2a1f578c9dcec6f106b7d6',
  'cheek/20': 'f623143fd03870163d7f76895eb9124952e3ef14b33f442af49feae1aea0df23',
}
const index = {}
await mkdir(out, { recursive: true })
async function save(file, bytes) {
  await writeFile(new URL(file, out), bytes)
  index[file] = { bytes: bytes.length, sha256: hash(bytes) }
}

async function source(name) {
  const bytes = await readFile(new URL('../artifacts/stage5/' + name + '.glb', web))
  assert.equal(hash(bytes), pins[name])
  return unpack(bytes)
}

// Blender stores the sampler accessors and views as a suffix. Enforce this
// explicitly so an exporter change cannot leave animation payload in the model.
function model({ doc, view }) {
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
function extract({ doc, view }, name, first, last) {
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
      assert.ok(times[0] === 0 && times[1] > last / 30)
      return new Track(key, [0], values.slice(0, width), InterpolateDiscrete)
    }
    assert.equal(s.interpolation, 'LINEAR')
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
    const width = track.getValueSize()
    assert.equal(values.length, width * floats(s.input).length)
    for (let f = first; f <= last; f++) {
      const actual = sample.evaluate(Math.fround((f - first) / 30))
      const start = s.interpolation === 'STEP' ? 0 : f * width
      for (let j = 0; j < width; j++) {
        error = Math.max(error, Math.abs(actual[j] - values[start + j]))
      }
    }
  }
  console.log(name, 'max sample delta', error)
  assert.ok(error <= 1e-6)
  return bytes
}

for (const piece of ['king', 'queen']) {
  const joined = await source('join/' + piece)
  const bytes = model(joined)
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 3)))
  await save(piece + '.glb', bytes)
  for (const [name, first, last] of [['rise', 0, 92], ['walk', 92, 212], ['turn', 212, 301]]) {
    await save(piece + '-' + name + '.json.gz', extract(joined, name, first, last))
  }
  if (piece === 'queen') {
    const cheek = await source('cheek/20')
    assert.equal(hash(model(cheek)), hash(bytes), '5C and 5D require the same model')
    for (const [i, name] of ['Palm_L', 'Palm_R', 'Lewis_L', 'Lewis_R'].entries()) {
      await save(piece + '-' + name + '.json.gz', extract(cheek, name, 181 * i, 181 * i + 180))
    }
  }
}
const bundle = await build({
  root: fileURLToPath(web), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/clips.js', formats: ['iife'], name: 'ClipLab' } },
})
await writeFile(new URL('clips.js', out), bundle[0].output[0].code)
await writeFile(new URL('index.html', out), await readFile(new URL('study/clips.html', web)))
await writeFile(new URL('manifest.json', out), JSON.stringify(index, null, 2))
console.table(Object.fromEntries(Object.entries(index).map(([k, v]) => [k, v.bytes])))
