// Build a standalone, read-only viewer for the two 5D motion studies.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import validator from 'gltf-validator'
import { build } from 'vite'
import { hash } from './contract.mjs'

const root = new URL('../', import.meta.url)
const dir = new URL('../artifacts/stage5/join/', root)
const read = name => readFile(new URL(name, dir))
const assets = []
for (const name of ['queen', 'king']) {
  const report = JSON.parse(await read(name + '.json'))
  const bytes = await read(name + '.glb')
  assert.equal(hash(bytes), report.sha256)
  assert.equal(hash(await read(name + '.blend')), report.blend)
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  const lock = JSON.parse(await readFile(new URL('../assets/characters/' + name + (name === 'queen' ? '/runtime-3b5.json' : '/runtime-4d.json'), root)))
  const counts = Object.fromEntries(doc.meshes.map(mesh => [
    mesh.name, mesh.primitives.reduce((n, p) => n + doc.accessors[p.indices].count / 3, 0)
  ]))
  assert.deepEqual(counts, { ...lock.triangles, [report.throne]: name === 'queen' ? 6900 : lock.props.KingThroneMesh })
  assert.equal(doc.skins[0].joints.length, name === 'queen' ? 62 : 63)
  assert.equal(doc.animations.length, 1)
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 5)))
  assets.push(`<script type="application/octet-stream" id="${name}">${bytes.toString('base64')}</script>`)
}
const bundle = await build({
  root: fileURLToPath(root), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/join.js', formats: ['iife'], name: 'MotionJoin' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const html = await readFile(new URL('study/join.html', root), 'utf8')
await writeFile(new URL('index.html', dir), html.replace('<!-- viewer -->', () =>
  assets.join('') + '<script>' + script + '</script>'))
