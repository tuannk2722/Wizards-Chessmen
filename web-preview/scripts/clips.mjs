// QA only. Extract the approved 5D models once, then package independent Three.js tracks.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { extract, model } from './clip-pack.mjs'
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
