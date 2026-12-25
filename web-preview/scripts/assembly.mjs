import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { hash } from './glb.mjs'

const web = new URL('../', import.meta.url)
const take = process.argv[2]
assert.match(take, /^[\w-]+$/)
const out = new URL('../artifacts/6d/' + take + '/', web)
const library = {}
for (const piece of ['queen', 'king']) {
  const dir = new URL('../assets/animations/humanoid/' + piece + '/', web)
  const manifest = JSON.parse(await readFile(new URL('manifest.json', dir)))
  assert.equal(manifest.piece, piece)
  assert.equal(manifest.level, '20')
  assert.equal(manifest.fps, 30)
  assert.equal(Object.keys(manifest.clips).length, piece === 'queen' ? 16 : 1)
  const data = {}
  for (const [key, item] of Object.entries({ model: manifest.model, ...manifest.clips })) {
    const file = key === 'model' ? 'model.glb' : item.file
    if (key !== 'model') {
      assert.match(file, /^[A-Za-z]+\/[A-Za-z]+\.json\.gz$/)
      assert.equal(file, item.group + '/' + key + '.json.gz')
    }
    const bytes = await readFile(new URL(file, dir))
    assert.equal(hash(bytes), item.sha256)
    data[key] = bytes.toString('base64')
  }
  library[piece] = { manifest, data }
}
const bundle = await build({
  root: fileURLToPath(web), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/assembly.js', formats: ['iife'], name: 'Join' } }
})
await mkdir(new URL('../', out), { recursive: true })
await mkdir(out)
await writeFile(new URL('library.js', out), 'window.library=' + JSON.stringify(library))
await writeFile(new URL('viewer.js', out), bundle[0].output[0].code)
await writeFile(new URL('index.html', out), await readFile(new URL('study/assembly.html', web)))
console.log(fileURLToPath(out))
