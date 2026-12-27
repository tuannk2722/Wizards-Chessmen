import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import validator from 'gltf-validator'
import { hash, unpack } from './glb.mjs'
import { source as sourceLock, lock, verifyCombatInputs, workDir } from './m31-lock.mjs'
import { boardScale } from '../game/dimensions.ts'
import { combatAssets } from './m32.mjs'

// Repackage the approved board without resampling geometry, UVs or textures.
// Only the JSON chunk changes. All three meshes are identity root nodes in r5.
function resizeBoard(source) {
  const { doc } = unpack(source)
  assert.deepEqual(doc.nodes.map(n=>n.name), ['Board64','Border','Ruins'])
  for (const node of doc.nodes) node.scale = [boardScale,boardScale,boardScale]
  const json = Buffer.from(JSON.stringify(doc))
  const padded = Buffer.alloc(Math.ceil(json.length/4)*4, 32)
  json.copy(padded)
  const bytes = Buffer.concat([source.subarray(0,20),padded,source.subarray(20+source.readUInt32LE(12))])
  bytes.writeUInt32LE(bytes.length,8)
  bytes.writeUInt32LE(padded.length,12)
  return bytes
}

const web = new URL('../', import.meta.url)
const base = new URL('../artifacts/m31/', web)
const [take='play-'+Date.now(), boardDir=sourceLock.board, piecesDir=sourceLock.pieces] = process.argv.slice(2)
const out = workDir(take)
await verifyCombatInputs()
for(const name of [boardDir,piecesDir]) assert.match(name, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
const data = {}, manifest = {}
for(const [name,expected] of Object.entries(sourceLock.inputs)){
  const board = name==='board.glb'
  const source = await readFile(new URL((board?boardDir:piecesDir)+'/'+name, base))
  assert.equal(hash(source),expected,name)
  const bytes = board ? resizeBoard(source) : source
  const sha256 = hash(bytes)
  if(name.endsWith('.glb')) {
    const { doc } = unpack(bytes)
    assert.ok(doc.images?.every(image => !image.uri) ?? true)
    if(board) {
      assert.equal(sha256,lock.sha256['board70.glb'],'board70.glb')
      assert.ok(doc.nodes.some(n=>n.name==='Board64'))
      const { issues } = await validator.validateBytes(bytes)
      assert.equal(issues.numErrors + issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,4)))
    }
  }
  manifest[name] = { sha256, bytes:bytes.length }
  data[name] = bytes.toString('base64')
}
const combat=await combatAssets(manifest['knight.glb'].sha256)
const [bundle] = await build({
  root:fileURLToPath(web), configFile:false, publicDir:false,
  define:{ 'process.env.NODE_ENV': JSON.stringify('production') },
  esbuild:{jsx:'automatic'},
  build:{ write:false, target:'es2022', lib:{entry:'game/main.tsx',formats:['iife'],name:'Chessmen'} }
})
await mkdir(out)
await writeFile(new URL('board70.glb',out),Buffer.from(data['board.glb'],'base64'))
const script = bundle.output.find(o=>o.type==='chunk')
await writeFile(new URL('game.js',out),script.code)
await writeFile(new URL('manifest.json',out),JSON.stringify({...manifest,combat:combat.metadata},null,2))
await writeFile(new URL('combat.js',out),combat.script)
await copyFile(new URL('game/index.html',web),new URL('m32.html',out))
// Classic script so the same folder also works via file:// without a local server.
await writeFile(new URL('models.js',out),'window.models='+JSON.stringify(data)+';')
for (const name of ['index.html','game.css']) await copyFile(new URL('game/'+name,web),new URL(name,out))
await copyFile(new URL('node_modules/chess.js/LICENSE',web),new URL('chess.js-LICENSE.txt',out))
console.log(fileURLToPath(new URL('index.html',out)))
