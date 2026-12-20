import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import validator from 'gltf-validator'
import { build } from 'vite'
import { hash } from '../scripts/contract.mjs'

const dir = '../validation/latest/queen-rig/'
const pose = JSON.parse(await readFile(dir + 'seated.json'))
const bytes = await readFile(dir + 'seated.glb')
assert.equal(hash(await readFile('../assets/characters/queen/seated.blend')), pose.source)
const report = JSON.parse(await readFile('../validation/latest/queen-rig.json'))
const catalog = JSON.parse(await readFile('.draft/queen/manifest.json'))
const seated = catalog.poses.find(p => p.id === 'seat')
assert.equal(report.sha256, hash(await readFile('../assets/characters/queen/rig.blend')))
assert.equal(report.source, catalog.modelSha256)
assert.equal(report.seated, pose.source)
assert.equal(seated.source, pose.source)
assert.equal(seated.geometry, pose.geometry)
assert.equal(seated.sha256, pose.sha256)
assert.equal(hash(bytes), pose.sha256)
const { issues } = await validator.validateBytes(new Uint8Array(bytes), { uri: pose.model })
assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages.slice(0, 3)))
const bundle = await build({
  configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/support.js', formats: ['iife'], name: 'Support' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const data = JSON.stringify({ pose, bytes: bytes.toString('base64') }).replaceAll('<', '\\u003c')
await writeFile(dir + 'seated.html', `<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hậu trên ngai · Dáng tĩnh</title>
<style>
body{margin:0;background:radial-gradient(ellipse,#364746,#101a1d);color:#ffedce;font:16px system-ui}
main{height:100dvh}canvas{display:block}nav{position:absolute;top:12px;left:12px;display:flex;align-items:center;
gap:14px;background:#132122ed;border-radius:10px;padding:10px}select{font:inherit;background:#253534;color:inherit;padding:4px}
</style><main></main><nav><select aria-label="Góc nhìn">
<option value="hero">Góc chéo</option><option value="front">Chính diện</option>
<option value="left">Tay vịn</option><option value="right">Trên đùi</option>
<option value="back">Từ sau</option></select><label><input type="checkbox" checked> Tay áo</label></nav>
<script type="application/json" id="data">${data}</script><script>${script}</script></html>`)

const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 800 } })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) })
  await page.goto(pathToFileURL(dir + 'seated.html').href)
  await page.locator('[data-ready]').waitFor({ timeout: 20000 })
  for (const angle of ['hero', 'front', 'left', 'right', 'back']) {
    await page.selectOption('select', angle)
    if (angle !== 'back') {
      await page.mouse.move(400, 400)
      await page.mouse.wheel(0, angle === 'hero' ? -250 : -1300)
    }
    await page.waitForTimeout(350)
    await page.screenshot({ path: dir + 'chrome-' + angle + '.png' })
  }
  await page.selectOption('select', 'front')
  await page.uncheck('input')
  await page.screenshot({ path: dir + 'chrome-arms.png' })
  await page.check('input')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.selectOption('select', 'hero')
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.screenshot({ path: dir + 'chrome-mobile.png' })
  // Exercise a damaged embedded GLB in isolation, then reopen the original.
  const damaged = await browser.newPage()
  await damaged.setContent((await readFile(dir + 'seated.html', 'utf8')).replace(bytes.toString('base64'), '!'))
  await damaged.getByText('Không mở được dáng ngồi.').waitFor()
  await damaged.close()
  await page.reload()
  await page.locator('[data-ready]').waitFor({ timeout: 20000 })
  assert.deepEqual(errors, [])
  await writeFile(dir + 'browser.json', JSON.stringify({ chrome: browser.version(), issues, errors }))
} finally {
  await browser.close()
}
