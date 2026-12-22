import assert from 'node:assert/strict'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { benchmark } from './benchmark.mjs'
import { hash } from '../scripts/contract.mjs'

const run = process.argv[2] || String(Date.now())
assert.match(run, /^[\w-]+$/)
const dst = new URL('../../artifacts/king-4d/' + run + '/', import.meta.url)
await mkdir(dst)
const root = new URL('../../validation/latest/king-4d/', import.meta.url)
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-precise-memory-info'] })
const report = { date: new Date(), version: browser.version(), results: [], errors: [], files: {} }
const smoke = process.argv.includes('--smoke')
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text())
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) report.errors.push(r.url())
  })
  const ready = async () => {
    await page.waitForFunction(() => window.lab || document.querySelector('#load a'))
    assert.ok(await page.evaluate(() => Boolean(window.lab)), await page.textContent('#load'))
  }
  const open = async (tier, query) => {
    await page.goto(new URL(tier + '/board.html?' + query, root).href)
    await ready()
  }
  await open(16, 'mode=board')
  await page.click('#play')
  assert.equal(await page.textContent('#play'), 'Phát')
  const frame = () => page.evaluate(() => lab.renderer.info.render.frame)
  const paused = await frame()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  assert.equal(await frame(), paused)
  await page.mouse.move(600, 375)
  await page.mouse.down()
  await page.mouse.move(680, 400)
  await page.mouse.up()
  await page.waitForFunction(f => lab.renderer.info.render.frame > f, paused)
  const cachedCalls = await page.evaluate(() => lab.renderer.info.render.calls)
  await page.click('#play')
  await page.waitForFunction(n => lab.renderer.info.render.calls > n, cachedCalls)
  await page.selectOption('#mode', 'pair')
  await page.waitForFunction(() => window.lab?.count === 2)
  await page.addInitScript(() => {
    if (location.hash === '#bad') Uint8Array.fromBase64 = () => new Uint8Array([1, 2])
  })
  await page.goto(new URL('16/board.html#bad', root).href)
  await page.waitForSelector('#load a')
  await open(16, 'mode=board&camera=wide')
  const rows = []
  for (const tier of smoke ? [16] : [12, 16, 20]) {
    const html = await readFile(new URL(tier + '/board.html', root))
    report.files[tier] = { bytes: html.length, sha256: hash(html) }
    for (const mode of ['solo', 'pair', 'board', 'idle', 'switch']) {
      for (const camera of ['near', 'wide']) rows.push({ tier, mode, camera, quality: 'mid' })
    }
    for (const quality of ['low', 'high'])
      for (const camera of ['near', 'wide']) rows.push({ tier, mode: 'board', camera, quality })
    if (tier === 16)
      for (const mode of ['seat', 'grip']) rows.push({ tier, mode, camera: 'near', quality: 'mid' })
  }
  if (process.argv.includes('--ab')) {
    rows.length = 0
    for (const camera of ['near', 'wide']) {
      for (const fx of [1, 0]) rows.push({ tier: 20, mode: 'board', quality: 'high', camera, fx })
      for (const mode of ['idle', 'rest']) rows.push({ tier: 20, mode, quality: 'mid', camera })
    }
  }
  for (const scenario of rows) {
    const { tier, mode, camera, quality } = scenario
    await open(tier, new URLSearchParams({ ...scenario, test: 1 }))
    for (const [id, value] of Object.entries({ mode, camera, quality, fx: String(scenario.fx ?? 0) }))
      assert.equal(await page.inputValue('#' + id), value)
    const info = await page.evaluate(() => ({ count: lab.count, rigs: lab.rigs }))
    const count = ['idle', 'board', 'rest', 'switch'].includes(mode) ? 32 : mode === 'pair' ? 2 : 1
    assert.equal(info.count, count)
    assert.equal(info.rigs, mode === 'idle' ? 4 : Math.min(2, count))
    const poses = await page.evaluate((fraction) => {
      const sample = (t) => {
        lab.draw(t * lab.last)
        return lab.poses()
      }
      const start = sample(0)
      const first = sample(fraction)
      sample(1)
      sample(0)
      const second = sample(fraction)
      return first.map((joints, i) => ({
        motion: Math.max(...joints.map((v, j) => Math.abs(v - start[i][j]))),
        replayError: Math.max(...joints.map((v, j) => Math.abs(v - second[i][j]))),
      }))
    }, mode === 'idle' ? 0.25 : 0.4)
    assert.equal(poses.length, info.rigs)
    for (const pose of poses) {
      assert.ok(pose.motion > 0.0001 && pose.replayError < 1e-6, JSON.stringify({ scenario, pose }))
    }
    if (quality !== 'low') {
      const [changed, repeated, resumed] = await page.evaluate(() =>
        [1, 1, 2].map(f => {
          lab.draw(f)
          return lab.renderer.info.render.calls
        }),
      )
      assert.ok(repeated < changed && resumed === changed, JSON.stringify({ scenario, changed, repeated, resumed }))
    }
    const result = smoke ? {} : await page.evaluate(benchmark, { rounds: 2, frames: 120 })
    if (!smoke) {
      assert.ok(result.frame.n === 240 && result.calls > 0 && result.triangles > 0)
      assert.ok(
        result.resources.every(
          (r) =>
            r.geometries === result.resources[0].geometries && r.textures === result.resources[0].textures,
        ),
      )
      assert.equal(result.fx, scenario.fx === 1)
      if (mode === 'rest') {
        const original = report.results.find(r => r.camera === camera && r.mode === 'idle')
        assert.equal(result.triangles, original.triangles)
        assert.ok(result.calls < original.calls)
      }
    }
    console.log(tier, mode, camera, quality, result.fps?.toFixed(1), result.frame?.p95, result.gpuName)
    report.results.push({ ...scenario, ...info, poses, ...result })
    await writeFile(new URL('measurements.json', dst), JSON.stringify(report))
    if (process.argv.includes('--ab') || (quality === 'mid' && (tier === 16 || mode === 'board'))) {
      await page.evaluate(() => lab.draw(lab.last * 0.45))
      await page.screenshot({ path: fileURLToPath(new URL([tier, mode, camera, scenario.fx ?? 0].join('-') + '.png', dst)) })
    }
    assert.deepEqual(report.errors, [])
  }
} finally {
  await browser.close()
}
