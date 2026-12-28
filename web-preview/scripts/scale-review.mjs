import assert from 'node:assert/strict'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import lock from '../../assets/m33cd.json' with { type:'json' }
import approved from '../../assets/characters/knight/scale.json' with { type:'json' }
import bishopLock from '../../assets/characters/bishop/scale.json' with { type:'json' }
import parts from '../../assets/sources/parts.json' with { type:'json' }
import { cell, knightScale } from '../game/dimensions.ts'
import { hash, unpack } from './glb.mjs'

const [name, flag, ...extra] = process.argv.slice(2)
const verify = name === '--verify'
const inherit = flag === '--from-approved' || flag === '--from-knight'
assert.ok(!extra.length && (!flag || ((inherit || flag === '--bishop') && !verify)))
const locked = [approved.take, bishopLock.take]
if (!verify) {
  assert.match(name, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
  assert.ok(!locked.includes(name.toLowerCase()), 'Bản đã chốt. Dùng tên lượt mới.')
}
const web = new URL('../', import.meta.url)
const source = new URL('../artifacts/m31/' + lock.take + '/', web)
const root = new URL('../artifacts/scale-review/', web)
const knightDir = new URL(approved.take + '/', root)
const bishopDir = new URL(bishopLock.take + '/', root)
assert.equal(bishopLock.status, 'approved')
assert.equal(bishopLock.knightTake, approved.take)
assert.equal(bishopLock.sourceTake, lock.take)
assert.equal(bishopLock.cellMm, approved.cellMm)
assert.equal(lock.status, 'approved')
assert.equal(approved.status, 'approved')
assert.equal(approved.sourceTake, lock.take)
assert.equal(cell * 1000, approved.cellMm)
assert.equal(knightScale, approved.knightScale)
const models = await readFile(new URL('models.js', source))
assert.equal(hash(models), lock.sha256['models.js'])

for (const take of verify ? locked : [name]) {
  const out = new URL(take + '/', root)
  const read = path => readFile(new URL(path, inherit ? knightDir : out))
  const bishop = verify ? take === bishopLock.take : flag === '--from-approved' || flag === '--bishop'
  if (!verify && !inherit && !bishop) {
    assert.ok(!(await readdir(out)).includes('bishop.glb'), 'Dùng --bishop để giữ Tượng trong phòng.')
  }
  const candidate = await read('knight.glb')
  const { doc } = unpack(candidate)
  assert.equal(doc.animations[0].name, approved.rest)
  assert.ok(doc.animations.some(a => a.name === approved.jump))
  assert.ok(doc.images.every(i => !i.uri))
  const pinned = hash(candidate) === approved.sha256['knight.glb']
  const inputs = new Map()
  let addition = ''
  let bishopTake = take
  if (bishop) {
    assert.ok(pinned, 'Tượng phải đặt cạnh Mã đã duyệt')
    const readBishop = path => readFile(new URL(path, inherit ? bishopDir : out))
    const glb = await readBishop('bishop.glb')
    if (verify || inherit || hash(glb) === bishopLock.sha256['bishop.glb']) {
      bishopTake = bishopLock.take
      for (const [path, sha] of Object.entries(bishopLock.sha256)) {
        const bytes = path === 'bishop.glb' ? glb : await readBishop(path)
        assert.equal(hash(bytes), sha, path)
        inputs.set(path, bytes)
      }
      const meta = JSON.parse(inputs.get('bishop.json'))
      assert.equal(meta.blend, bishopLock.sha256['bishop.blend'])
      assert.equal(meta.glb, bishopLock.sha256['bishop.glb'])
      const checks = JSON.parse(await readFile(new URL('chrome-bishop/checks.json', bishopDir)))
      assert.equal(checks.sha256, meta.glb)
      assert.ok(checks.data.shared && !checks.errors.length && !checks.issues.numErrors && !checks.issues.numWarnings)
      for (const key of ['width','depth','height','radius']) {
        assert.equal(+checks.data.metrics.after.b[key].toFixed(7), bishopLock[key+'Mm'])
      }
      const lineup = JSON.parse(await readFile(new URL('metrics/result.json', bishopDir)))
      assert.equal(lineup.take, bishopLock.take)
      assert.equal(lineup.bishopSHA256, meta.glb)
      assert.equal(lineup.candidateSHA256, approved.sha256['knight.glb'])
      assert.equal(lineup.modelsSHA256, lock.sha256['models.js'])
      assert.deepEqual(lineup.pieces.b.xyz, [bishopLock.widthMm, bishopLock.heightMm, bishopLock.depthMm])
      assert.equal(lineup.pieces.b.radius, bishopLock.radiusMm)
      assert.equal(lineup.pieces.b.maxTeamDelta, 0)
    }
    const { doc } = unpack(glb)
    assert.ok(!doc.images && !doc.skins && !doc.animations)
    assert.ok(doc.meshes.every(m=>m.primitives.every(p=>p.attributes.COLOR_0!=null)), 'Thiếu màu ngà')
    const layers = Object.values(parts.bishop).flat()
    assert.deepEqual(doc.nodes.filter(n=>n.mesh!=null).map(n=>n.name).sort(), layers.sort())
    addition = 'window.bishop="' + glb.toString('base64') + '";'
    console.log('Tượng', hash(glb))
  }
  if (verify || inherit) {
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
  const [bundle] = await build({
    root:fileURLToPath(web), configFile:false, publicDir:false,
    define:{ WITH_BISHOP:JSON.stringify(bishop) },
    build:{ write:false, target:'es2022', lib:{entry:'study/scale-review.ts',formats:['iife'],name:'ScaleReview'} }
  })
  const html = await readFile(new URL('study/scale-review.html', web), 'utf8')
  const label = bishop ? 'Tượng ' + bishopTake + ' · Mã ' + approved.take
    : pinned ? 'Mã ' + approved.take + ' · Đã duyệt' : 'Ứng viên'
  const room = {
    'models.js': models,
    'candidate.js': 'window.candidate="' + candidate.toString('base64') + '";' + addition,
    'room.js': bundle.output.find(o => o.type === 'chunk').code,
    'chess.js-LICENSE.txt': await readFile(new URL('node_modules/chess.js/LICENSE', web)),
    'index.css': await readFile(new URL('study/scale-review.css', web)),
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
