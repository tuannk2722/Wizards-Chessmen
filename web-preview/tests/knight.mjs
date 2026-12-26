import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { hash } from '../scripts/contract.mjs'

const take = process.argv[2]
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const dir = new URL('../../artifacts/knight/' + take + '/', import.meta.url)
const out = new URL('chrome/', dir)
const { sizeMm, glbSha256 } = JSON.parse(await readFile(new URL('audit.json', dir)))
const result = JSON.parse(await readFile(new URL('validator.json', dir)))
assert.equal(glbSha256, result.glbSha256)
assert.equal(hash(await readFile(new URL('knight.glb', dir))), glbSha256)
const contacts = JSON.parse(await readFile(new URL('blender/contacts.json', dir)))
const legs = JSON.parse(await readFile(new URL('blender/legs.json', dir)))
for (const level of ['blend', 'glb']) {
  assert.equal(legs[level].selfIntersections, 0)
  for (const frame of ['frameL', 'frameR']) {
    assert.ok(legs[level].treadPairs[frame] > 0)
    const { instepMm, leftMm, rightMm } = legs[level].clearance[frame]
    // r5 had a rectangular opening with 1.55 mm above the instep.
    assert.ok(instepMm > 0 && instepMm < 1 && leftMm > 0 && rightMm > 0)
  }
  assert.equal(Object.keys(contacts[level]).length, 10)
  for (const [name, { pairs }] of Object.entries(contacts[level])) {
    assert.ok(pairs > 0, level + ' lost support at ' + name)
  }
}
await mkdir(out)
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = [], captures = {}
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 860 } })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) })
  await page.goto(new URL('index.html', dir).href, { timeout: 90000 })
  await page.locator('body[data-ready="knight"]').waitFor()
  const embedded = await page.locator('#model').evaluate(async el => {
    const bytes = Uint8Array.fromBase64(el.textContent)
    return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex()
  })
  assert.equal(embedded, glbSha256)
  const mm = JSON.parse(await page.getAttribute('#stats', 'data-mm'))
  assert.ok(mm.every((n, i) => Math.abs(n - sizeMm[i]) < .001))
  const canvas = page.locator('canvas')
  const height = (await canvas.boundingBox()).height
  await page.setViewportSize({ width: 980, height: Math.round(860 + 720 - height) })
  const screen = async name => {
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await writeFile(new URL(name + '.png', out), await page.screenshot({ fullPage: true }))
  }
  await screen('desktop')
  const views = await page.locator('#view option').evaluateAll(options => options.map(o => o.value))
  assert.equal(views.length, 42)
  for (const id of views) {
    // Read pixels immediately after the draw without enabling preserveDrawingBuffer.
    const levels = await page.evaluate(value => {
      const select = document.getElementById('view')
      select.value = value
      select.dispatchEvent(new Event('change'))
      const sample = document.createElement('canvas')
      sample.width = sample.height = 96
      const ctx = sample.getContext('2d')
      ctx.drawImage(document.querySelector('canvas'), 0, 0, 96, 96)
      return new Set(ctx.getImageData(0, 0, 96, 96).data).size
    }, id)
    assert.ok(levels > 16, 'Blank view ' + id)
    const visible = (await page.getAttribute('#layers', 'data-visible')).split(',')
    const expected = { profile: 11, handle: 12, shield: 11, saddle: 11, hip: 10, waist: 4, left: 10, right: 10, under: 4, back: 10, armor: 1, lining: 1, bare: 9, legs: 4, footL: 11, footR: 11, sole: 9, tack: 5, rider: 1 }
    if (['bend', 'opposite', 'leg', 'greave', 'calf', 'knee', 'boot', 'heel', 'outsole'].includes(id)) {
      assert.deepEqual(visible, ['knight_rider.figure'], id)
    } else if (['instep', 'arch', 'step', 'rear'].includes(id)) {
      assert.deepEqual(visible, ['knight_rider.figure', 'frameL', 'frameR', 'strapL', 'strapR'], id)
    } else if (id === 'archOnly') {
      assert.deepEqual(visible, ['frameL', 'strapL'])
    } else {
      assert.equal(visible.length, expected[id] ?? 12, id)
    }
    if (['hip','waist','left','right','back','under','armor','lining','bare'].includes(id)) {
      assert.equal(visible.includes('knight_rider.fabric'), id !== 'bare', id)
    }
    const png = await canvas.screenshot()
    await writeFile(new URL(id + '.png', out), png)
    captures[id] = { visible, levels, sha256: hash(png) }
  }
  await page.click('#reset')
  assert.equal(await page.inputValue('#view'), '45')
  assert.equal(await page.locator('#layers input:checked').count(), 12)
  await page.check('#colors')
  const colored = await canvas.screenshot()
  assert.notEqual(hash(colored), captures['45'].sha256)
  await writeFile(new URL('colors.png', out), colored)
  for (const id of ['profile', 'arch']) {
    await page.selectOption('#view', id)
    const tinted = await canvas.screenshot()
    assert.notEqual(hash(tinted), captures[id].sha256)
    await writeFile(new URL(id + '-colors.png', out), tinted)
  }
  await page.click('#reset')
  await page.uncheck('#all')
  assert.equal(await page.locator('#layers input:checked').count(), 0)
  await page.check('#horse')
  assert.equal(await page.getAttribute('#layers', 'data-visible'), 'horse')
  await page.click('#reset')
  assert.equal(await page.isChecked('#colors'), false)
  const box = await canvas.boundingBox()
  await page.mouse.move(box.x + 200, box.y + 200)
  await page.mouse.down()
  await page.mouse.move(box.x + 350, box.y + 200, { steps: 3 })
  await page.mouse.up()
  const rotated = hash(await canvas.screenshot())
  assert.notEqual(rotated, captures['45'].sha256)
  await page.mouse.wheel(0, -240)
  assert.notEqual(hash(await canvas.screenshot()), rotated)
  await page.click('#reset')
  await page.setViewportSize({ width: 390, height: 844 })
  await screen('mobile')
  // Exercise the failure path with an in-memory copy, leaving the take intact.
  const broken = await browser.newPage()
  const html = await readFile(new URL('index.html', dir), 'utf8')
  await broken.setContent(html.replace(/(<script id="model"[^>]*>)[^<]+/, '$1AAAA'))
  await broken.getByText('Không mở được mô hình.').waitFor()
  assert.ok(await broken.isDisabled('#reset'))
  await broken.goto(new URL('index.html', dir).href)
  await broken.locator('body[data-ready="knight"]').waitFor()
  await broken.close()
  await page.reload()
  await page.locator('body[data-ready="knight"]').waitFor()
  assert.equal(await page.locator('#layers input:checked').count(), 12)
  assert.deepEqual(errors, [])
  const log = { chrome: browser.version(), glbSha256, mm, captures, errors }
  await writeFile(new URL('checks.json', out), JSON.stringify(log, null, 2))
  console.log('Knight', take, log.chrome, views.length, 'views')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
