import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { hash } from './glb.mjs'
import { queenRuntime } from './queen-m2.mjs'
import { serveFiles } from './runtime.mjs'

const web = new URL('../', import.meta.url)
const take = process.argv[2]
assert.match(take, /^[\w-]+$/)
const out = new URL('../artifacts/6d/' + take + '/', web)
const library = { queen: await queenRuntime() }
{
  const piece = 'king'
  const dir = new URL('../assets/animations/humanoid/' + piece + '/', web)
  const manifest = JSON.parse(await readFile(new URL('manifest.json', dir)))
  assert.equal(manifest.piece, piece)
  assert.equal(manifest.level, '20')
  assert.equal(manifest.fps, 30)
  assert.equal(Object.keys(manifest.clips).length, 1)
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
const files = new Map([
  ['library.js', 'window.library=' + JSON.stringify(library)],
  ['viewer.js', bundle[0].output[0].code],
  ['index.html', await readFile(new URL('study/assembly.html', web))]
])
if (take === '--serve') {
  await serveFiles(8770, null, {}, files)
  console.log('http://127.0.0.1:8770/')
} else {
  await mkdir(new URL('../', out), { recursive: true })
  await mkdir(out)
  for (const [name, bytes] of files) await writeFile(new URL(name, out), bytes)
  console.log(fileURLToPath(out))
}
