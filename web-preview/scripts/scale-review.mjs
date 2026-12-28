import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import lock from '../../assets/m33cd.json' with { type:'json' }
import approved from '../../assets/characters/knight/scale.json' with { type:'json' }
import { cell, knightScale } from '../game/dimensions.ts'
import { hash, unpack } from './glb.mjs'

const [name, flag] = process.argv.slice(2)
const verify = name === '--verify'
const inherit = flag === '--from-approved'
assert.ok(!flag || (inherit && !verify))
const take = verify ? approved.take : name
assert.match(take, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
assert.ok(verify || take.toLowerCase() !== approved.take, 'Bản đã chốt. Dùng tên lượt mới.')
const web = new URL('../', import.meta.url)
const source = new URL('../artifacts/m31/' + lock.take + '/', web)
const root = new URL('../artifacts/scale-review/', web)
const out = new URL(take + '/', root)
const input = inherit ? new URL(approved.take + '/', root) : out
const read = path => readFile(new URL(path, input))
const candidate = await read('knight.glb')
const { doc } = unpack(candidate)
assert.equal(doc.animations[0].name, approved.rest)
assert.ok(doc.animations.some(a => a.name === approved.jump))
assert.ok(doc.images.every(i => !i.uri))
assert.equal(lock.status, 'approved')
assert.equal(approved.status, 'approved')
assert.equal(approved.sourceTake, lock.take)
assert.equal(cell * 1000, approved.cellMm)
assert.equal(knightScale, approved.knightScale)
const models = await readFile(new URL('models.js', source))
assert.equal(hash(models), lock.sha256['models.js'])
const pinned = hash(candidate) === approved.sha256['knight.glb']
const inputs = new Map()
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
  const metrics = JSON.parse(await read('metrics/result.json'))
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
  build:{ write:false, target:'es2022', lib:{entry:'study/scale-review.ts',formats:['iife'],name:'ScaleReview'} }
})
const html = await readFile(new URL('study/scale-review.html', web), 'utf8')
const room = {
  'models.js': models,
  'candidate.js': 'window.candidate="' + candidate.toString('base64') + '";',
  'room.js': bundle.output.find(o => o.type === 'chunk').code,
  'chess.js-LICENSE.txt': await readFile(new URL('node_modules/chess.js/LICENSE', web)),
  'index.css': await readFile(new URL('study/scale-review.css', web)),
  'index.html': html.replaceAll('{{knight}}', pinned ? 'Mã ' + approved.take + ' · Đã duyệt' : 'Ứng viên')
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
