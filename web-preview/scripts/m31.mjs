import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import validator from 'gltf-validator'
import { hash, unpack } from './glb.mjs'
import { source as sourceLock, lock, verifyCombatInputs, verifyScaleInputs, workDir } from './m31-lock.mjs'
import { boardScale, cell, knightScale } from '../game/dimensions.ts'
import { dressKing } from './scale-pack.mjs'
import { measureMotion } from './motion-metrics.mjs'
import { combatAssets } from './m32.mjs'
import { stoneSounds } from './m33b-sound.mjs'
import queen from '../../assets/animations/m33c-queen.json' with {type:'json'}
import measurements from '../../assets/animations/scale-pawn.json' with {type:'json'}
import scale from '../../assets/scale.json' with {type:'json'}
import revision from '../../assets/scale-f.json' with {type:'json'}
import lap from '../../assets/characters/king/lap.json' with {type:'json'}
import pawn from '../../assets/m33a.json' with {type:'json'}
import { clip } from '../pawn/attack.ts'
import { verifyPawnContacts } from './pawn-contacts.mjs'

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
const measureOnly = take==='--measure-motion'
if(measureOnly)assert.equal(process.argv.length,3)
const out = measureOnly ? null : workDir(take)
await verifyCombatInputs()
for(const name of [boardDir,piecesDir]) assert.match(name, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
assert.equal(pawn.status,'approved')
assert.deepEqual(clip,pawn.clip)
const data = {}, manifest = {}
await verifyScaleInputs()
assert.equal(scale.cellMm,cell*1000)
const lapPath=Object.keys(revision.sha256).find(file=>file.endsWith('/lap.glb'))
assert.ok(lapPath,'Thiếu bản xuất Vua r11')
const updates={'lap.glb':new URL('../'+lapPath,web)}
const hashes={'lap.glb':revision.sha256[lapPath]}
for(const name of ['rook','bishop','knight']){
  const pin=JSON.parse(await readFile(new URL('../assets/characters/'+name+'/scale.json',web)))
  assert.equal(pin.status,'approved')
  assert.equal(pin.take,scale[name+'Take'])
  if(name==='knight')assert.equal(pin.knightScale,knightScale)
  const file=name==='knight'?'knight.glb':name+'-'+pin.take+'.glb'
  updates[file]=new URL('../artifacts/scale-review/'+pin.take+'/'+name+'.glb',web)
  hashes[file]=pin.sha256[name+'.glb']
}
const queenFile='fracture/queen.glb'
const retained=Object.fromEntries(['board.glb','queen.glb','queen.json.gz','throne.glb']
  .map(name=>[name,sourceLock.inputs[name]]))
const king=await readFile(new URL(piecesDir+'/king.glb',base))
assert.equal(hash(king),sourceLock.inputs['king.glb'])
const inputs={...retained,...hashes,[queenFile]:queen.sha256,'pawn.glb':pawn.sha256['pawn.glb'],
  'fracture/chips.glb':pawn.sha256['fracture/chips.glb']}
for(const [name,expected] of Object.entries(inputs)){
  const board = name==='board.glb'
  const dir=pawn.sha256[name] ? '../m33a/'+pawn.take : board?boardDir:piecesDir
  const source = await readFile(updates[name] ?? new URL(name===queenFile?'../m33c/'+queen.take+'/queen.glb':dir+'/'+name, base))
  assert.equal(hash(source),expected,name)
  const bytes = board ? resizeBoard(source) : name==='lap.glb' ? dressKing(source,king) : source
  if(name==='pawn.glb') verifyPawnContacts(scale,measurements,bytes)
  const sha256 = hash(bytes)
  if(name.endsWith('.glb')) {
    const { doc } = unpack(bytes)
    assert.ok(doc.images?.every(image => !image.uri) ?? true)
    if(board)assert.equal(sha256,lock.sha256['board70.glb'],'board70.glb')
    if(board || updates[name] || pawn.sha256[name] || name===queenFile) {
      if(board)assert.ok(doc.nodes.some(n=>n.name==='Board64'))
      const { issues } = await validator.validateBytes(bytes)
      assert.equal(issues.numErrors + issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,4)))
    }
  }
  manifest[name] = { sha256, bytes:bytes.length }
  data[name] = bytes.toString('base64')
}
const metricsFile=new URL('game/motionMetrics.json',web)
const motion=await measureMotion(data)
if(measureOnly){
  await writeFile(metricsFile,JSON.stringify(motion,null,2)+'\n')
  console.log(fileURLToPath(metricsFile))
  process.exit(0)
}
assert.deepEqual(motion,JSON.parse(await readFile(metricsFile)),
  'Đường bao khác số đo từ gói ván. Kiểm nguồn rồi chạy node web-preview/scripts/m31.mjs --measure-motion')
const combat=await combatAssets(manifest['knight.glb'].sha256)
const {move,attack,sources}=await stoneSounds(combat.metadata.audio.sources['Queen_Move.wav'])
for(const [name,samples] of Object.entries({'move.f32':move,'pawn.f32':attack})){
  const bytes=Buffer.from(samples.buffer)
  manifest[name]={sha256:hash(bytes),bytes:bytes.length}
  data[name]=bytes.toString('base64')
}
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
await writeFile(new URL('manifest.json',out),JSON.stringify({...manifest,...measurements,scale,motion,kingTake:lap.take,combat:combat.metadata,
  pawn:{clip,sources,rate:48000}},null,2))
await writeFile(new URL('combat.js',out),combat.script)
await copyFile(new URL('game/index.html',web),new URL('m32.html',out))
// Classic script so the same folder also works via file:// without a local server.
for(const name of [queenFile,'fracture/chips.glb','move.f32','pawn.f32'])data[name+'.sha256']=manifest[name].sha256
await writeFile(new URL('models.js',out),'window.models='+JSON.stringify(data)+';')
for (const name of ['index.html','game.css']) await copyFile(new URL('game/'+name,web),new URL(name,out))
await copyFile(new URL('node_modules/chess.js/LICENSE',web),new URL('chess.js-LICENSE.txt',out))
console.log(fileURLToPath(new URL('index.html',out)))
