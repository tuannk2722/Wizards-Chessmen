import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import validator from 'gltf-validator'
import { hash, unpack } from './glb.mjs'
import { lock, workDir } from './m31-lock.mjs'

const web = new URL('../', import.meta.url)
const base = new URL('../artifacts/m31/', web)
const [take='play-'+Date.now(), boardDir=lock.board, piecesDir=lock.pieces] = process.argv.slice(2)
const out = workDir(take)
for(const name of [boardDir,piecesDir]) assert.match(name, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
const data = {}, manifest = {}
for(const [name,expected] of Object.entries(lock.inputs)){
  const board = name==='board.glb'
  const bytes = await readFile(new URL((board?boardDir:piecesDir)+'/'+name, base))
  const sha256 = hash(bytes)
  assert.equal(sha256,expected,name)
  if(name.endsWith('.glb')) {
    const { doc } = unpack(bytes)
    assert.ok(doc.images?.every(image => !image.uri) ?? true)
    if(board) {
      assert.ok(doc.nodes.some(n=>n.name==='Board64'))
      const { issues } = await validator.validateBytes(bytes)
      assert.equal(issues.numErrors + issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,4)))
    }
  }
  manifest[name] = { sha256, bytes:bytes.length }
  data[name] = bytes.toString('base64')
}
const [bundle] = await build({
  root:fileURLToPath(web), configFile:false, publicDir:false,
  define:{ 'process.env.NODE_ENV': JSON.stringify('production') },
  esbuild:{jsx:'automatic'},
  build:{ write:false, target:'es2022', lib:{entry:'game/main.tsx',formats:['iife'],name:'Chessmen'} }
})
await mkdir(out)
const script = bundle.output.find(o=>o.type==='chunk')
await writeFile(new URL('game.js',out),script.code)
await writeFile(new URL('manifest.json',out),JSON.stringify(manifest,null,2))
// Classic script so the same folder also works via file:// without a local server.
await writeFile(new URL('models.js',out),'window.models='+JSON.stringify(data)+';')
for (const name of ['index.html','game.css']) await copyFile(new URL('game/'+name,web),new URL(name,out))
await copyFile(new URL('node_modules/chess.js/LICENSE',web),new URL('chess.js-LICENSE.txt',out))
console.log(fileURLToPath(new URL('index.html',out)))
