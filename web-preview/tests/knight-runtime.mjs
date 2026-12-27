import { chromium } from 'playwright-core'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { build } from 'vite'
import { fileURLToPath } from 'node:url'
import { benchmark } from './benchmark.mjs'
import { serveFiles } from '../scripts/runtime.mjs'
import { hash } from '../scripts/glb.mjs'
import { queenRuntime } from '../scripts/queen-m2.mjs'

const [take, level, mode = 'review'] = process.argv.slice(2)
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
assert.match(level, /^(24|36|48)$/)
const web = new URL('../', import.meta.url)
process.chdir(fileURLToPath(web))
const folder = '../artifacts/knight-runtime/' + take + '/' + level + '/'
const manifest = JSON.parse(await readFile(folder + 'manifest.json'))
const bytes = await readFile(folder + 'knight.glb')
assert.equal(hash(bytes), manifest.sha256)
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-precise-memory-info'] })
const errors = []
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('404')) {
    console.log(m.text())
    errors.push(m.text())
  }
})
let server
try {
  if (mode === 'review') {
    const out = folder + 'chrome/'
    await mkdir(out)
    const url = new URL(folder + 'index.html', web)
    assert.ok((await readFile(url, 'utf8')).includes(bytes.toString('base64')))
    await page.goto(url.href)
    await page.waitForSelector('[data-ready="knight"]')
    const shot = async (name) => page.locator('canvas').screenshot({ path: out + name + '.png' })
    for (const faction of ['Ivory', 'Crimson']) {
      await page.selectOption('#faction', faction)
      for (const view of [
        '0',
        '45',
        '90',
        '180',
        '270',
        '315',
        'board',
        'face',
        'mount',
        'profile',
        'spear',
        'handle',
        'saddle',
        'sole',
        'below',
        'under',
        'cuff',
        'horse',
        'rider'
      ]) {
        await page.selectOption('#view', view)
        await shot(faction + '-' + view)
      }
    }
    await page.click('#reset')
    await page.selectOption('#view', 'face')
    await page.uncheck('#relief')
    await shot('flat')
    await page.click('#reset')
    for (const [i, { name, end }] of manifest.clips.entries()) {
      await page.selectOption('#clip', name)
      assert.equal(+(await page.getAttribute('#pose', 'max')), end)
      for (const frame of [
        [0, 12, 19],
        [17, 31, 66],
        [21, 35, 43],
        [32, 60, 74],
        [48, 53, 64],
        [8, 25, 36]
      ][i]) {
        await page.locator('#pose').evaluate((el, f) => {
          el.value = f
          el.dispatchEvent(new Event('input'))
        }, frame)
        await shot(name + '-' + frame)
      }
      for (const speed of ['1', '.25', '-.25', '-1']) {
        await page.selectOption('#speed', speed)
        const before = await page.inputValue('#pose')
        await page.click('#play')
        await page.waitForFunction((b) => document.querySelector('#pose').value !== b, before)
        await page.click('#play')
      }
    }
    await page.click('#reset')
    await page.uncheck('#all')
    assert.equal(await page.textContent('#count'), '0 / 12')
    await page.check('#all')
    await page.reload()
    await page.waitForSelector('[data-ready="knight"]')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: out + 'mobile.png' })
    await writeFile(
      out + 'checks.json',
      JSON.stringify({ chrome: browser.version(), errors, sha256: hash(bytes) })
    )
  } else {
    assert.ok(['budget', 'soak'].includes(mode))
    const output = folder + (mode === 'soak' ? 'soak/' : 'metrics/')
    await mkdir(output)
    const files = ['pawn', 'king', 'bishop', 'rook']
    const aliases = Object.fromEntries(files.map((n) => [n + '.glb', 'queen-runtime/' + n + '.glb']))
    const { data } = await queenRuntime()
    const inputs = {}
    for (const [file, src] of Object.entries(aliases))
      inputs[file] = hash(await readFile('../validation/latest/' + src))
    for (const [file, key] of [['queen.glb', 'model'], ['throne.glb', 'throne'], ['StandUp.json.gz', 'StandUp']]) {
      const payload = Buffer.from(data[key], 'base64')
      inputs[file] = hash(payload)
      await writeFile(output + file, payload)
    }
    const js = await build({
      configFile: false,
      publicDir: false,
      build: { write: false, lib: { entry: 'study/knight-budget.js', formats: ['es'] } }
    })
    await writeFile(output + 'budget.js', js[0].output[0].code)
    await writeFile(
      output + 'index.html',
      '<style>body{margin:0;background:#19292e}</style><canvas></canvas><script type=module src="budget.js"></script>'
    )
    await writeFile(output + 'knight.glb', bytes)
    server = await serveFiles(0, output, aliases)
    const base = 'http://127.0.0.1:' + server.address().port + '/'
    const report = { chrome: browser.version(), sha256: hash(bytes), inputs, results: {} }
    await page.route('**/knight.glb', (r) => r.fulfill({ status: 404 }))
    await page.goto(base)
    await page.waitForSelector('body[data-error*="404"]')
    await page.unroute('**/knight.glb')
    for (const [name, query] of mode === 'soak'
      ? [['board', 'board']]
      : [
          ['pair', ''],
          ['rigs', 'board&rigs'],
          ['board', 'board'],
          ['low', 'board&quality=low']
        ]) {
      await page.goto(base + '?' + query)
      await page.waitForFunction(() => window.lab)
      const r = await page.evaluate(benchmark, { frames: 120, rounds: mode === 'soak' ? 15 : 2 })
      assert.ok(
        r.resources.every(
          (row) => row.textures === r.resources[0].textures && row.geometries === r.resources[0].geometries
        )
      )
      report.results[name] = r
      console.log(name, r.frame, r.fps, r.gpu)
      await page.screenshot({ path: output + name + '.png' })
    }
    await writeFile(output + 'results.json', JSON.stringify(report, null, 2))
  }
  assert.deepEqual(errors, [])
} finally {
  server?.close()
  await browser.close()
}
