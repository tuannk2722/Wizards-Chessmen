import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { hash } from '../scripts/contract.mjs'

const round = process.argv[2] ?? Date.now().toString()
assert.match(round, /^[a-zA-Z0-9_-]+$/)
const dir = new URL('../../validation/latest/king-4a/', import.meta.url)
const out = new URL('../../artifacts/king-4a-web/' + round + '/', import.meta.url)
const report = JSON.parse(await readFile(new URL('export.json', dir)))
const validator = JSON.parse(await readFile(new URL('validator.json', dir)))
for (const [id, data] of Object.entries(validator)) {
  assert.equal(data.sha256, hash(await readFile(new URL(id + '.glb', dir))))
  assert.equal(data.sha256, report[id].sha256)
}
await mkdir(new URL('../', out), { recursive: true })
await mkdir(out)
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = [], captures = {}
try {
  const page = await browser.newPage({ viewport: { width: 926, height: 790 } })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) })
  await page.goto(new URL('index.html', dir).href, { timeout: 90000 })
  const checked = new Set()
  const checkAsset = async id => {
    await page.waitForFunction(name => document.body.dataset.ready === name, id, { timeout: 90000 })
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    if (checked.has(id)) return
    const digest = await page.locator('#glb-' + id).evaluate(async el => {
      const bytes = Uint8Array.fromBase64(el.textContent)
      return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex()
    })
    assert.equal(digest, report[id].sha256, 'Stale offline asset ' + id)
    const mm = JSON.parse(await page.getAttribute('#stats', 'data-mm'))
    assert.ok(mm.every((n, i) => Math.abs(n - report[id].sizeMm[i]) < .001), id + ' dimensions ' + mm)
    checked.add(id)
  }
  const shot = async (prefix, angle) => {
    const name = prefix + '-' + angle
    const { png, levels } = await page.evaluate(value => {
      const select = document.querySelector('#view')
      select.value = value
      if (!select.value) throw Error('Missing view ' + value)
      select.dispatchEvent(new Event('change'))
      const canvas = document.querySelector('canvas')
      const sample = document.createElement('canvas')
      sample.width = sample.height = 96
      const ctx = sample.getContext('2d')
      ctx.drawImage(canvas, 0, 0, 96, 96)
      const pixels = ctx.getImageData(0, 0, 96, 96).data
      return { png: canvas.toDataURL().split(',')[1], levels: new Set(pixels).size }
    }, String(angle))
    assert.ok(levels > 16, 'Blank view ' + name)
    const bytes = Buffer.from(png, 'base64')
    captures[name] = { levels, sha256: hash(bytes) }
    await writeFile(new URL(name + '.png', out), bytes)
  }
  const screen = async name => page.screenshot({ path: fileURLToPath(new URL(name + '.png', out)), fullPage: true })
  const angles = [0, 45, 90, 135, 180, 225, 270, 315]
  await checkAsset('king')
  await screen('desktop')
  const before = await page.locator('canvas').screenshot()
  await page.mouse.move(300, 300)
  await page.mouse.down()
  await page.mouse.move(460, 300, { steps: 4 })
  await page.mouse.up()
  assert.notDeepEqual(await page.locator('canvas').screenshot(), before)
  await page.click('#reset')
  for (const a of [...angles, 'face', 'head', 'hem', 'bottom', 'cuffL', 'cuffR']) await shot('full', a)
  await page.check('#colors')
  await shot('layers', 0)
  await page.uncheck('#Cloak')
  assert.ok(await page.locator('#clothes').evaluate(box => box.indeterminate))
  await shot('tunic', 0)
  await page.uncheck('#colors')
  await page.uncheck('#clothes')
  await shot('unclothed', 0)
  await page.uncheck('#HairBeard')
  await page.uncheck('#Crown')
  assert.equal(await page.getAttribute('#layers', 'data-visible'), 'Body')
  for (const a of [...angles, 'face', 'torso', 'back', 'hip', 'knee', 'shoes', 'bottom',
    'armL', 'armR', 'pitL', 'pitR', 'handL', 'handR', 'palmL', 'palmR']) await shot('body', a)
  assert.notEqual(captures['body-0'].sha256, captures['full-0'].sha256)
  await page.uncheck('#Body')
  for (const side of ['L', 'R']) {
    await page.check('#Sleeve_' + side)
    assert.equal(await page.getAttribute('#layers', 'data-visible'), 'Sleeve_' + side)
    await shot('tube', 'cuff' + side)
    await page.uncheck('#Sleeve_' + side)
  }
  await page.check('#Robe')
  await shot('robe', 'bottom')
  await page.click('#reset')
  assert.equal(await page.inputValue('#view'), '0')
  assert.equal(await page.locator('#layers input:checked').count(), 9)
  // Exercise the error path on a yet-unloaded asset, keeping the file on disk intact.
  await page.evaluate(() => {
    const el = document.getElementById('glb-sword')
    el.before(el.cloneNode(true))
    document.getElementById('glb-sword').textContent = '!'
  })
  await page.selectOption('#asset', 'sword')
  await page.getByText('Không mở được mô hình.').waitFor()
  await page.evaluate(() => document.getElementById('glb-sword').remove())
  assert.equal(errors.length, 1)
  assert.match(errors.pop(), /base64/i)
  await page.selectOption('#asset', 'king')
  await checkAsset('king')
  for (const id of ['sword', 'scabbard', 'king_throne']) {
    await page.selectOption('#asset', id)
    await checkAsset(id)
    const detail = { sword: 'grip', scabbard: 'mouth', king_throne: 'seat' }[id]
    for (const a of [...angles, 'bottom', 'top', detail]) await shot(id, a)
  }
  await page.selectOption('#asset', 'king')
  await checkAsset('king')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.selectOption('#view', 'hem')
  await checkAsset('king')
  await screen('mobile')
  assert.deepEqual(errors, [])
  const log = { chrome: browser.version(), validator, errors, captures }
  await writeFile(new URL('browser.json', out), JSON.stringify(log, null, 2))
  console.log('King 4A', browser.version(), Object.keys(captures).length, 'views', fileURLToPath(out))
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
