import assert from 'node:assert/strict'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import lock from '../../assets/m33cd.json' with { type:'json' }
import approved from '../../assets/characters/knight/scale.json' with { type:'json' }
import bishopLock from '../../assets/characters/bishop/scale.json' with { type:'json' }
import rookLock from '../../assets/characters/rook/scale.json' with { type:'json' }
import scale from '../../assets/scale.json' with { type:'json' }
import parts from '../../assets/sources/parts.json' with { type:'json' }
import { cell, knightScale } from '../game/dimensions.ts'
import { hash, unpack } from './glb.mjs'

const [name, flag, ...extra] = process.argv.slice(2)
const verify = name === '--verify'
const fromScale = flag === '--from-approved' || flag === '--balance'
const inherit = fromScale || ['--from-rook','--from-bishop','--from-knight'].includes(flag)
assert.ok(!extra.length && (!flag || ((inherit || flag === '--bishop' || flag === '--rook') && !verify)))
const locked = [approved.take, bishopLock.take, rookLock.take, scale.take]
if (!verify) {
  assert.match(name, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
  // Only fresh inheritance (exclusive mkdir below) may create the E room.
  assert.ok(!locked.includes(name.toLowerCase()) || (fromScale && name===scale.take),
    'Bản đã chốt. Dùng tên lượt mới.')
}
const web = new URL('../', import.meta.url)
const source = new URL('../artifacts/m31/' + lock.take + '/', web)
const root = new URL('../artifacts/scale-review/', web)
const knightDir = new URL(approved.take + '/', root)
assert.equal(scale.stage,'E')
assert.equal(scale.rookTake,rookLock.take)
assert.equal(scale.bishopTake,bishopLock.take)
assert.deepEqual(Object.keys(scale.percent).sort(),['b','k','n','p','q','r'])
assert.ok(Object.values(scale.percent).every(v=>Number.isInteger(v) && v>=70 && v<=130))
assert.equal(rookLock.bishopTake, bishopLock.take)
for (const piece of [bishopLock,rookLock,scale]) {
  assert.equal(piece.status, 'approved')
  assert.equal(piece.knightTake, approved.take)
  assert.equal(piece.sourceTake, lock.take)
  assert.equal(piece.cellMm, approved.cellMm)
}
assert.equal(lock.status, 'approved')
assert.equal(approved.status, 'approved')
assert.equal(approved.sourceTake, lock.take)
assert.equal(cell * 1000, approved.cellMm)
assert.equal(knightScale, approved.knightScale)
const models = await readFile(new URL('models.js', source))
assert.equal(hash(models), lock.sha256['models.js'])

function staticModel(piece, glb) {
  const { doc } = unpack(glb)
  assert.ok(!doc.images && !doc.skins && !doc.animations)
  assert.ok(doc.meshes.every(m=>m.primitives.every(p=>p.attributes.COLOR_0!=null)), 'Thiếu màu ngà')
  const layers = Object.values(parts[piece]).flat()
  assert.deepEqual(doc.nodes.filter(n=>n.mesh!=null).map(n=>n.name).sort(), layers.sort())
  return 'window.' + piece + '="' + glb.toString('base64') + '";'
}

for (const take of verify ? locked : [name]) {
  const out = new URL(take + '/', root)
  const read = path => readFile(new URL(path, inherit ? knightDir : out))
  const balance = verify ? take === scale.take : fromScale
  const rook = balance || (verify ? take === rookLock.take : flag === '--from-rook' || flag === '--rook')
  const bishop = rook || (verify ? take === bishopLock.take : flag === '--from-bishop' || flag === '--bishop')
  if (!verify && !inherit && !rook) {
    const files = await readdir(out)
    assert.ok(!files.includes('rook.glb'), 'Dùng --rook để giữ Xe trong phòng.')
    assert.ok(bishop || !files.includes('bishop.glb'), 'Dùng --bishop để giữ Tượng trong phòng.')
  }
  const candidate = await read('knight.glb')
  const { doc } = unpack(candidate)
  assert.equal(doc.animations[0].name, approved.rest)
  assert.ok(doc.animations.some(a => a.name === approved.jump))
  assert.ok(doc.images.every(i => !i.uri))
  const pinned = hash(candidate) === approved.sha256['knight.glb']
  const inputs = new Map()
  let addition = ''
  async function addStatic(piece, id, pin, required) {
    assert.ok(pinned, 'Cần Mã đã duyệt')
    const dir = new URL(pin.take + '/', root)
    const readPiece = path => readFile(new URL(path, inherit ? dir : out))
    const glb = await readPiece(piece+'.glb')
    const sha = hash(glb)
    const fixed = sha === pin.sha256[piece+'.glb']
    if (required) assert.ok(fixed, piece+'.glb')
    if (fixed) {
      for (const [path, expected] of Object.entries(pin.sha256)) {
        const bytes = path === piece+'.glb' ? glb : await readPiece(path)
        assert.equal(hash(bytes), expected, path)
        inputs.set(path, bytes)
      }
      const checks = JSON.parse(await readFile(new URL('chrome-'+piece+'/checks.json', dir)))
      assert.equal(checks.sha256, sha)
      assert.ok(checks.data.shared && !checks.errors.length && !checks.issues.numErrors && !checks.issues.numWarnings)
      for (const key of ['width','depth','height','radius']) {
        assert.equal(+checks.data.metrics.after[id][key].toFixed(7), pin[key+'Mm'])
      }
      const lineup = JSON.parse(await readFile(new URL('metrics/result.json', dir)))
      assert.equal(lineup.take, pin.take)
      assert.equal(lineup[piece+'SHA256'], sha)
      assert.equal(lineup.bishopSHA256, bishopLock.sha256['bishop.glb'])
      assert.equal(lineup.candidateSHA256, approved.sha256['knight.glb'])
      assert.equal(lineup.modelsSHA256, hash(models))
      assert.deepEqual(lineup.pieces[id].xyz, [pin.widthMm, pin.heightMm, pin.depthMm])
      assert.equal(lineup.pieces[id].radius, pin.radiusMm)
      assert.equal(lineup.pieces[id].maxTeamDelta, 0)
    }
    const meta = JSON.parse(inputs.get(piece+'.json') ?? await readPiece(piece+'.json'))
    assert.equal(meta.glb, sha, piece+'.glb')
    assert.equal(meta.blend, hash(inputs.get(piece+'.blend') ?? await readPiece(piece+'.blend')), piece+'.blend')
    addition += staticModel(piece,glb)
    console.log(piece, sha)
    return fixed ? pin.take : take
  }
  const bishopTake = bishop && await addStatic('bishop','b',bishopLock,verify || inherit || rook)
  const rookTake = rook && await addStatic('rook','r',rookLock,verify || inherit)
  if (verify || inherit || rook) {
    assert.ok(pinned, 'GLB không khớp bản Mã đã duyệt')
    for (const [path, sha] of Object.entries(approved.sha256)) {
      const bytes = path === 'knight.glb' ? candidate : await read(path)
      assert.equal(hash(bytes), sha, path)
      inputs.set(path, bytes)
    }
    const meta = JSON.parse(inputs.get('preview.json'))
    assert.equal(meta.glbSha256, approved.sha256['knight.glb'])
    assert.equal(meta.blendSha256, approved.sha256['preview.blend'])
    assert.equal(meta.clips[approved.rest][1], approved.frame)
    for (const [file, sha] of Object.entries(meta.textures)) {
      const path = 'textures/' + file
      const bytes = await read(path)
      assert.equal(hash(bytes), sha, file)
      inputs.set(path, bytes)
    }
    const metrics = JSON.parse(await readFile(new URL('metrics/result.json', knightDir)))
    assert.equal(metrics.take, approved.take)
    assert.equal(metrics.candidateSHA256, meta.glbSha256)
    assert.equal(metrics.modelsSHA256, hash(models))
    assert.equal(metrics.knightScale, knightScale)
    const piece = metrics.pieces.candidate
    assert.equal(piece.maxTeamDelta, 0)
    assert.deepEqual(piece.xyz, [approved.widthMm, approved.heightMm, approved.depthMm])
    assert.equal(piece.radius, approved.radiusMm)
    for (const team of ['w','b']) assert.equal(piece.jumps[team].track.length, 73)
  }
  if (balance) {
    // r1 already contains the full King Posture clip and the Queen's seated pose.
    const { queenRuntime } = await import('./queen-m2.mjs')
    const { data } = await queenRuntime()
    addition += 'window.rise=' + JSON.stringify({StandUp:data.StandUp,SitDown:data.SitDown}) + ';'
  }
  const [bundle] = await build({
    root:fileURLToPath(web), configFile:false, publicDir:false,
    define:{ ROOM_LEGACY:'true', WITH_BISHOP:JSON.stringify(bishop), WITH_ROOK:JSON.stringify(rook), WITH_BALANCE:JSON.stringify(balance) },
    build:{ write:false, target:'es2022', lib:{entry:'study/scale-review.ts',formats:['iife'],name:'ScaleReview'} }
  })
  const html = await readFile(new URL('study/scale-review.html', web), 'utf8')
  const label = bishop ? (rook ? 'Xe ' + rookTake + ' · ' : '') + 'Tượng ' + bishopTake + ' · Mã ' + approved.take
    : pinned ? 'Mã ' + approved.take + ' · Đã duyệt' : 'Ứng viên'
  const room = {
    'models.js': models,
    'candidate.js': 'window.candidate="' + candidate.toString('base64') + '";' + addition,
    'room.js': bundle.output.find(o => o.type === 'chunk').code,
    'chess.js-LICENSE.txt': await readFile(new URL('node_modules/chess.js/LICENSE', web)),
    'index.css': await readFile(new URL('study/scale-review.css', web),'utf8')
      + (balance ? await readFile(new URL('study/scale-balance.css',web),'utf8') : ''),
    'index.html': html.replaceAll('{{knight}}', label)
  }
  if (inherit) {
    // A new room inherits the actual approved export. QA images and reports stay behind.
    await mkdir(out)
    await mkdir(new URL('textures/', out))
    for (const [path, bytes] of inputs) await writeFile(new URL(path, out), bytes, { flag:'wx' })
  }
  for (const [path, bytes] of Object.entries(room)) {
    if (verify) assert.equal(hash(await read(path)), hash(bytes), path)
    else await writeFile(new URL(path, out), bytes)
  }
  console.log(fileURLToPath(new URL('index.html', out)), hash(candidate))
}
