import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import validator from 'gltf-validator'
import { build } from 'vite'
import { hash } from './contract.mjs'
import { dir, work } from './trial-folder.mjs'

const root = new URL('../', import.meta.url)
const bundle = await build({
  root: fileURLToPath(root), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/trial.js', formats: ['iife'], name: 'Trial' } }
})
await writeFile(new URL('viewer.js',dir),bundle[0].output[0].code)
const html = await readFile(new URL('study/trial.html',root),'utf8')
await writeFile(new URL('index.html',dir),work ? html.replaceAll('6A','6B').replace('<html ', '<html data-work ') : html)
const lock = JSON.parse(await readFile(new URL('../assets/characters/queen/runtime-3b5.json',root)))
for (const id of work ? ['A1','B2'] : ['A1','B2','B1','A2','A3']) {
  for (const level of ['20','Master']) {
    const prefix = id+'_'+level
    if (!work && process.argv.length > 2 && !process.argv.slice(2).includes(prefix)) continue
    const path = new URL(id+(id==='B2'?'/r3/':id==='A2'?'/r5/':'/final/')+level+'/',dir)
    const report = JSON.parse(await readFile(new URL('result.json',path)))
    const bytes = await readFile(new URL('motion.glb',path))
    assert.equal(hash(bytes),report.glb)
    assert.equal(hash(await readFile(new URL('motion.blend',path))),report.blend)
    const doc = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
    assert.equal(doc.skins[0].joints.length,62)
    assert.equal(doc.animations.length,1)
    const counts = Object.fromEntries(doc.meshes.map(mesh => [
      mesh.name, mesh.primitives.reduce((n,p) => n + doc.accessors[p.indices].count/3,0)
    ]))
    if (level === '20') assert.deepEqual(counts,{...lock.triangles,ThroneMesh:6900})
    const { issues } = await validator.validateBytes(bytes)
    console.log(prefix, bytes.length, issues.numErrors, issues.numWarnings, report.seconds)
    assert.equal(issues.numErrors + issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,4)))
    await writeFile(new URL(prefix+'.js',dir),'window.'+prefix+'="'+bytes.toString('base64')+'"')
  }
}
