import { benchmark } from './benchmark.mjs'
import { checkQueenAnimation, samples } from './samples.mjs'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import validator from 'gltf-validator'
import { hash, verifyApproval } from '../scripts/contract.mjs'
import { dir, serve } from '../scripts/runtime.mjs'

const lock = JSON.parse(await readFile('../assets/characters/queen/runtime-3b5.json'))
assert.equal(lock.level, 20)
const checkOnly = process.argv.includes('--locked')
const compare = process.argv[2] === '--ab'
const levels = checkOnly || compare ? [lock.level] : [10, 20, 40]
let output = dir
if (compare) {
  const run = process.argv[3] ?? String(Date.now())
  assert.match(run, /^[\w-]+$/)
  output = '../artifacts/queen-runtime/' + run + '/'
  await mkdir('../artifacts/queen-runtime', { recursive: true })
  await mkdir(output)
}
const validation = {}
const masters = {}
for (const [clip, file] of Object.entries({
  motion: 'queen-motion/motion',
  arm: 'queen-motion/standing',
  seat: 'queen-posture/motion',
})) {
  const bytes = await readFile('../validation/latest/' + file + '.glb')
  const report = JSON.parse(await readFile('../validation/latest/' + file.split('/')[0] + '/export.json'))
  assert.equal(hash(bytes), clip === 'arm' ? report.standingGlb : report.glb)
  masters[clip] = samples(bytes)
}
async function verify(name, sha) {
  const bytes = await readFile(dir + name + '.glb')
  if (sha) assert.equal(hash(bytes), sha)
  if (name.startsWith('20-')) verifyApproval(bytes, lock.sha256[name + '.glb'], 'queen-runtime/' + name + '.glb')
  const { issues } = await validator.validateBytes(new Uint8Array(bytes))
  validation[name] = {
    bytes: bytes.length,
    sha: hash(bytes),
    errors: issues.numErrors,
    warnings: issues.numWarnings,
  }
  assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages.slice(0, 5)))
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  assert.equal(issues.numWarnings, 0)
  if (!sha) return
  checkQueenAnimation(gltf, name.split('-')[0], lock.triangles)
  assert.deepEqual(samples(bytes, gltf), masters[name.split('-')[1]])
  const channels = gltf.animations[0].channels
  assert.equal(channels.filter((c) => c.target.path === 'weights').length, name.endsWith('seat') ? 6 : 0)
}
for (const n of levels) {
  const report = JSON.parse(await readFile(dir + n + '.json'))
  if (n === lock.level) {
    assert.equal(report.geometry, lock.geometry)
    assert.deepEqual(report.triangles, lock.triangles)
    assert.equal(hash(await readFile(dir + 'normal.png')), lock.sha256['normal.png'])
  }
  assert.equal(report.source, hash(await readFile('../assets/characters/queen/model.blend')))
  assert.equal(report.throne, hash(await readFile('../assets/props/throne/model.blend')))
  for (const [clip, frames] of Object.entries({ seat: 197, arm: 151, motion: 908 })) {
    assert.equal(report.clips[clip].frames, frames)
    await verify(n + '-' + clip, report.clips[clip].sha256)
  }
  for (const i of [0, 196]) assert.equal(report.contacts[i].supports.length, 3)
}
if (checkOnly) {
  console.log('3B.5 · 20k OK', validation)
  process.exit(0)
}
for (const name of ['pawn', 'rook', 'knight', 'bishop', 'king']) await verify(name)
console.log(validation)
if (process.argv.includes('--validate')) process.exit(0)

const server = await serve(0)
const base = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-precise-memory-info'] })
const errors = []
const report = { date: new Date(), version: browser.version(), validation, results: [] }
async function run() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text())
  })
  const ready = () => page.waitForFunction(() => window.lab)
  async function open(mode, lod, quality, fx = 0) {
    await page.goto(base + '?test=1&mode=' + mode + '&lod=' + lod + '&quality=' + quality + '&fx=' + fx)
    await ready()
  }
  const cases = [
    ['seat', 'Master', 'low'],
    ['seat', 10, 'low'],
    ['seat', 20, 'low'],
    ['seat', 40, 'low'],
    ['pair', 20, 'low'],
    ['board', 10, 'low'],
    ['board', 20, 'low'],
    ['board', 40, 'low'],
    ['board', 20, 'mid'],
    ['board', 20, 'high'],
    ['board', 20, 'high', 1],
  ]
  for (const [mode, lod, quality, fx = 0] of cases) {
    if (compare && quality !== 'high') continue
    await open(mode, lod, quality, fx)
    for (const [id, value] of Object.entries({ mode, lod, quality, fx }))
      assert.equal(await page.inputValue('#' + id), String(value))
    const row = await page.evaluate(benchmark, {
      rounds: mode === 'board' && lod === 10 ? 5 : 2,
      frames: 120,
    })
    console.log(
      mode,
      lod,
      quality,
      fx,
      row.fps.toFixed(1),
      row.frame,
      row.calls,
      row.triangles,
      row.gpuName,
    )
    assert.equal(errors.length, 0, errors.join('\n'))
    assert.equal(row.fx, Boolean(fx))
    const first = row.resources[0]
    for (const r of row.resources)
      assert.ok(r.geometries === first.geometries && r.textures === first.textures)
    report.results.push({ mode, lod, quality, ...row })
    await writeFile(output + 'measurements.json', JSON.stringify(report))
  }
  if (compare) return
  await page.route('**/20-seat.glb', (r) => r.fulfill({ status: 404 }))
  await page.goto(base)
  await page.waitForSelector('#load a')
  await page.unroute('**/20-seat.glb')
  await page.click('#load a')
  await ready()
  assert.deepEqual(
    await page.evaluate(() => [
      document.querySelector('#lod').value,
      document.querySelector('#quality').value,
    ]),
    ['20', 'mid'],
  )
  await page.click('#play')
  await page.click('#slow')
  for (let i = 0; i < 5; i++) await page.click('#reset')
  await page.waitForFunction(() => !lab.root.visible)
  await page.click('#play')
  await page.waitForFunction(() => Number(document.querySelector('#frame').value) > 0)
  await page.mouse.move(540, 300)
  await page.mouse.down()
  await page.mouse.move(680, 400)
  await page.mouse.up()
  await page.reload()
  await ready()
  await page.screenshot({ path: dir + 'board.png' })
  for (const lod of levels)
    for (const clip of ['arm', 'motion', 'seat']) {
      await open(clip, lod, 'low')
      await page.evaluate(() => {
        for (let f = 0; f <= lab.last; f++) {
          lab.draw(f)
          if (lab.meshes.some((m) => !m.skeleton.boneMatrices.every(Number.isFinite)))
            throw Error('Invalid joint')
        }
      })
    }
  await page.setViewportSize({ width: 480, height: 480 })
  for (const lod of ['Master', ...levels])
    for (const clip of ['arm', 'seat']) {
      await open(clip, lod, 'mid')
      const shots =
        clip === 'arm'
          ? [
              [0, 0],
              [32, 45],
              [107, 0],
              [107, -90],
              [107, 90],
              [107, 180],
              [72, 90],
              [130, 45],
              [150, 0],
            ]
          : [
              [0, 45],
              [25, -90],
              [52, 90],
              [92, 180],
              [146, 90],
              [177, -90],
              [196, 45],
            ]
      for (const [frame, angle] of shots) {
        const png = await page.evaluate(
          ([f, a]) => {
            lab.view(a, f === 107 ? 2.35 : 1.3)
            lab.draw(f)
            return lab.renderer.domElement.toDataURL()
          },
          [frame, angle],
        )
        await writeFile(
          dir + 'c-' + String(lod).toLowerCase() + '-' + clip + '-' + frame + '-' + angle + '.png',
          Buffer.from(png.split(',')[1], 'base64'),
        )
      }
    }
  assert.deepEqual(errors, [])
  await writeFile(dir + 'browser.json', JSON.stringify({ ...report, recovery: true }))
}
try {
  await run()
} finally {
  await browser.close()
  server.close()
}
