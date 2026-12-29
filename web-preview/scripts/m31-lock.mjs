import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { hash } from './glb.mjs'
import source from '../../assets/m31.json' with { type: 'json' }
import lock from '../../assets/m31-70.json' with { type: 'json' }
import game from '../../assets/m32.json' with { type: 'json' }
import m33cd from '../../assets/m33cd.json' with { type: 'json' }
import queen from '../../assets/animations/m33c-queen.json' with { type: 'json' }
import prior from '../../assets/m33b.json' with { type: 'json' }
import pawn from '../../assets/m33a.json' with { type: 'json' }
import m2 from '../../assets/animations/m2.json' with { type: 'json' }
import archive from '../../assets/scale-f.json' with {type:'json'}
import runtime from '../../assets/scale-f-runtime.json' with {type:'json'}
import metrics from '../game/motionMetrics.json' with {type:'json'}
import lap from '../../assets/characters/king/lap.json' with {type:'json'}
import scale from '../../assets/scale.json' with {type:'json'}

export { lock, source, runtime }
const base = new URL('../../artifacts/m31/', import.meta.url)
for (const release of [source, lock, m2, game, pawn, prior, m33cd, runtime]) assert.equal(release.status, 'approved')
assert.equal(m33cd.sourceTake,prior.take)
assert.equal(prior.sourceTake,game.take)
assert.equal(prior.pawnTake,pawn.take)
assert.equal(lock.sourceTake, source.take)
assert.equal(game.sourceTake, lock.take)
assert.equal(game.combatTake, m2.take)
assert.equal(runtime.sourceTake,archive.take)
assert.deepEqual(Object.keys(runtime.files).sort(),['game.js','manifest.json'])
const reserved = [source.take, source.board, source.pieces, lock.take, lock.measurements, game.take, prior.take, m33cd.take, archive.take, runtime.take]

export function workDir(name) {
  assert.match(name, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
  assert.ok(!reserved.includes(name.toLowerCase()), 'Bản đã khóa. Dùng tên lượt mới.')
  return new URL(name + '/', base)
}

// Read a sealed F package or a scratch build. Writers must use workDir.
export function gameDir(take=runtime.take){
  if(take===runtime.take || take===archive.take)return new URL(take+'/',base)
  return workDir(take)
}

async function verify(dir, files) {
  for (const [name, expected] of Object.entries(files)) {
    const file = new URL(name, dir)
    assert.equal(hash(await readFile(file)), expected, file.pathname)
  }
}

export async function verifyCombatInputs() {
  const inputs=new URL('../../assets/animations/', import.meta.url)
  await verify(inputs, game.inputs)
  await verify(inputs, m33cd.inputs)
}

export async function verifyScaleInputs(){
  assert.equal(lap.status,'approved')
  assert.equal(scale.status,'approved')
  assert.equal(archive.kingTake,lap.take)
  assert.equal(lap.scaleTake,scale.take)
  assert.equal(lap.percent,scale.percent.k)
  await verify(new URL('../../',base),archive.sha256)
  await verify(new URL('../king-lap/'+lap.take+'/',base),lap.sha256)
}

// Check the archived F inputs and the seven files inherited by the release.
async function verifyArchive(){
  const dir=gameDir(archive.take)
  await verifyScaleInputs()
  await verify(dir,archive.files)
  const manifest=JSON.parse(await readFile(new URL('manifest.json',dir)))
  assert.deepEqual(manifest.scale,scale)
  assert.equal(manifest.kingTake,lap.take)
  assert.deepEqual(manifest.pawn.clip,pawn.clip)
  assert.equal(manifest['board.glb'].sha256,lock.sha256['board70.glb'])
  for(const name of ['bishop','rook','knight']){
    const file=new URL('../../assets/characters/'+name+'/scale.json',base)
    const pin=JSON.parse(await readFile(file))
    assert.equal(pin.status,'approved')
    assert.equal(pin.take,scale[name+'Take'])
    const asset=name+(name==='knight'?'':'-'+pin.take)+'.glb'
    assert.equal(manifest[asset].sha256,pin.sha256[name+'.glb'])
    await verify(new URL('../scale-review/'+pin.take+'/',base),{[name+'.glb']:manifest[asset].sha256})
  }
  return manifest
}

async function verifyGame(dir, release, boardHash) {
  await verify(dir, release.sha256)
  const { combat, ...manifest } = JSON.parse(await readFile(new URL('manifest.json', dir)))
  const assets = Object.fromEntries(Object.entries(manifest).map(([name, file]) => [name, file.sha256]))
  assert.deepEqual(assets, { ...source.inputs, 'board.glb': boardHash })
  if (release === game) {
    const scene = new URL('../m2/' + m2.take + '/', base)
    for (const name of ['demo/manifest.json', '16.json', '16.bin', 'recovery/motion.glb']) {
      await verify(scene, { [name]: m2.sha256[name] })
    }
    const demo = JSON.parse(await readFile(new URL('demo/manifest.json', scene)))
    await verify(new URL('../6e/m2/', base), { 'motion.glb': demo.queen })
    assert.equal(assets['knight.glb'], demo.knight)
    assert.equal(combat.source, demo.queen)
    assert.equal(combat.return, m2.sha256['recovery/motion.glb'])
    assert.equal(combat.files['shards.bin'].sha256, m2.sha256['16.bin'])
    assert.deepEqual(combat.audio.sources, demo.audio.sources)
    assert.equal(combat.files['sound.f32'].sha256, combat.audio.sha256)
  } else assert.equal(combat, undefined)
  console.log(release.stage, release.take, '✓', new URL('index.html', dir).href)
}

// Verify r2 independently. Only the executable and the measured motion
// section of the manifest differ in r4. All seven other hashes carry over.
export async function verifyRuntime(take=runtime.take){
  const original=await verifyArchive()
  if(take===archive.take)return original
  const dir=gameDir(take)
  await verify(dir,{...archive.files,...runtime.files})
  const manifest=JSON.parse(await readFile(new URL('manifest.json',dir)))
  assert.deepEqual(manifest,{...original,motion:metrics})
  return manifest
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2)
  assert.ok([0, 1, 3].includes(args.length), 'game:check [lượt [bàn quân]]')
  const [take, board, pieces] = args
  const dir = new URL(m33cd.take + '/', base)
  const boardDir = board ? workDir(board) : new URL(source.board + '/', base)
  const piecesDir = pieces ? workDir(pieces) : new URL(source.pieces + '/', base)
  for (const [name, sha] of Object.entries(source.inputs)) {
    await verify(name === 'board.glb' ? boardDir : piecesDir, { [name]: sha })
  }
  await verifyCombatInputs()
  if (!take) {
    const original = new URL(source.take + '/', base)
    await verify(original, source.evidence)
    await verifyGame(original, source, source.inputs['board.glb'])
    const board70 = new URL(lock.take + '/', base)
    await verify(board70, lock.evidence)
    await verify(new URL(lock.measurements + '/', base), lock.geometry)
    await verifyGame(board70, lock, lock.sha256['board70.glb'])
    const previous=new URL(game.take+'/',base)
    await verify(previous, game.evidence)
    await verifyGame(previous, game, lock.sha256['board70.glb'])
    await verify(new URL('../m32/', base), game.measurements)
    await verify(new URL(prior.take+'/',base),prior.sha256)
    await verify(new URL('../',base),prior.evidence)
    await verify(new URL('../',base),m33cd.evidence)
    await verify(new URL('../',base),runtime.evidence)
  }
  await verify(new URL('../m33b/r1/',base),prior.sources)
  await verify(dir,m33cd.sha256)
  const manifest=JSON.parse(await readFile(new URL('manifest.json',dir)))
  assert.deepEqual(manifest.pawn.clip,pawn.clip)
  assert.equal(manifest['fracture/queen.glb'].sha256,queen.sha256)
  await verify(new URL('../m33c/'+queen.take+'/',base),{'queen.glb':queen.sha256})
  for(const name of ['pawn.glb','fracture/chips.glb']){
    assert.equal(manifest[name].sha256,pawn.sha256[name])
    await verify(new URL('../m33a/'+pawn.take+'/',base),{[name]:pawn.sha256[name]})
  }
  assert.equal(m33cd.sha256['combat.js'],game.sha256['combat.js'])
  console.log(m33cd.stage,m33cd.take,'✓',new URL('index.html',dir).href)
  await verifyRuntime(take)
  const candidate=take??runtime.take
  console.log(runtime.stage,candidate,candidate===archive.take?'archive':candidate===runtime.take?runtime.status:'rebuild','✓',
    new URL('index.html',gameDir(candidate)).href)
}
