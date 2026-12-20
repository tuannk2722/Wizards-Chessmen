import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import validator from 'gltf-validator'
import { build } from 'vite'
import { hash } from './contract.mjs'

const dir = '../validation/latest/queen-bind/'
const report = JSON.parse(await readFile(dir + 'measurements.json'))
assert.equal(hash(await readFile('../assets/masters/retopo04/rest.blend')), report.modelSha256,
  'Reference changed. Run study_queen.py again.')
const models = {}
const results = {}
for (const key of ['T', 'A']) {
  const bytes = await readFile(dir + key + '.glb')
  assert.equal(hash(bytes), report.glbSha256[key])
  const model = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
  assert.equal(model.animations.length, 1)
  assert.equal(model.nodes.filter(node => node.skin != null).length, 4)
  const check = await validator.validateBytes(new Uint8Array(bytes), { uri: key + '.glb' })
  results[key] = check.issues
  console.log(key, check.issues.numErrors, 'errors,', check.issues.numWarnings, 'warnings')
  assert.equal(check.issues.numErrors, 0, JSON.stringify(check.issues.messages.slice(0, 4)))
  models[key] = bytes.toString('base64')
}
await writeFile(dir + 'validator.json', JSON.stringify(results, null, 2))
const bundle = await build({
  configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/view.js', formats: ['iife'], name: 'BindStudy' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const html = await readFile('study/index.html', 'utf8')
const data = JSON.stringify({ report, models }).replaceAll('<', '\\u003c')
await writeFile(dir + 'index.html', html.replace('<!-- viewer -->', () =>
  '<script type="application/json" id="data">' + data + '</script><script>' + script + '</script>'))
