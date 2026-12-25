// Stage 6C. Package independent clips using the Step 0 Three.js representation.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import validator from 'gltf-validator'
import { build } from 'vite'
import { extract, model } from './clip-pack.mjs'
import { hash, unpack } from './glb.mjs'

const [, , take, flag] = process.argv
assert.match(take, /^[a-zA-Z0-9_-]+$/)
assert.ok(!flag || flag === '--author')
const web = new URL('../', import.meta.url)
const dir = new URL('../artifacts/6c/' + take + '/', web)
const library = {}
const info = bytes => ({ bytes: bytes.length, sha256: hash(bytes) })

async function validate(bytes) {
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 4)))
}

async function pack(piece, level) {
  const id = piece + '_' + level
  const folder = new URL(piece + '/' + level + '/', dir)
  const source = new URL('../assets/characters/' + piece + '/', web)
  const report = JSON.parse(await readFile(new URL('result.json', folder)))
  const blend = await readFile(new URL('animation.blend', report.author ? source : folder))
  const bytes = await readFile(new URL('motion.glb', folder))
  assert.equal(hash(blend), report.blend)
  assert.equal(hash(bytes), report.glb)
  await validate(bytes)
  const glb = unpack(bytes)
  const { doc } = glb
  assert.equal(doc.skins[0].joints.length, piece === 'queen' ? 62 : 63)
  if (level === '20') {
    const { triangles } = JSON.parse(await readFile(new URL('runtime.json', source)))
    if (piece === 'queen') triangles.ThroneMesh = 6900
    assert.deepEqual(Object.fromEntries(doc.meshes.map(m => [m.name,
      m.primitives.reduce((n,p) => n + doc.accessors[p.indices].count / 3, 0)])), triangles)
  }
  const base = model(glb)
  await validate(base)
  const clips = {}
  const manifest = { piece, level, fps: 30, blend: report.blend, glb: report.glb,
    model: info(base), clips: report.clips }
  const files = new Map([['model.glb', base]])
  for (const [name, c] of Object.entries(report.clips)) {
    assert.match(name, /^[A-Za-z]+$/)
    assert.ok(['Hands','Posture','Interaction','Locomotion'].includes(c.group))
    const data = extract(glb, 'AN_' + (piece === 'queen' ? 'Queen' : 'King') + '_' + name, c.start, c.end)
    c.file = c.group + '/' + name + '.json.gz'
    Object.assign(c, info(data))
    files.set(c.file, data)
    clips[name] = data.toString('base64')
  }
  library[id] = report.clips
  const payload = { model: base.toString('base64'), clips }
  await writeFile(new URL(id+'.js', dir), 'window.'+id+'='+JSON.stringify(payload))
  const index = JSON.stringify(manifest,null,2)
  await writeFile(new URL('manifest.json', folder), index)
  console.log(id, 'validated, bytes', [...files.values()].reduce((a,b) => a+b.length,0))
  return { files, index, author: report.author }
}

const outputs = {}
for (const piece of ['queen','king']) {
  outputs[piece] = await pack(piece, '20')
  const master = await pack(piece, 'Master')
  assert.deepEqual(Object.keys(library[piece+'_20']), Object.keys(library[piece+'_Master']))
  if (flag) assert.ok(master.author)
}
const bundle = await build({
  root: fileURLToPath(web), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/trial.js', formats: ['iife'], name: 'Trial' } }
})
await writeFile(new URL('viewer.js',dir),'window.library6c='+JSON.stringify(library)+';\n'+bundle[0].output[0].code)
const html = await readFile(new URL('study/trial.html',web),'utf8')
await writeFile(new URL('index.html',dir), html.replaceAll('Hậu','Thư viện').replaceAll('6A','6C'))

// Authoring output is opt-in. Never replace a prior library or hand edits.
if (flag) {
  const base = new URL('../assets/animations/humanoid/',web)
  await mkdir(new URL('../',base),{recursive:true})
  await mkdir(base)
  for (const [piece,{files,index}] of Object.entries(outputs)) {
    const folder = new URL(piece+'/',base)
    for (const [file,data] of files) {
      const path = new URL(file,folder)
      await mkdir(new URL('.',path),{recursive:true})
      await writeFile(path,data,{flag:'wx'})
      assert.equal(hash(await readFile(path)),hash(data))
    }
    await writeFile(new URL('manifest.json',folder),index,{flag:'wx'})
  }
}
