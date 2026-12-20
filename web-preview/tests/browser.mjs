import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const dir = '../validation/latest/browser'
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 840 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  const url = 'http://127.0.0.1:' + server.httpServer.address().port
  const capture = async name => {
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    assert.ok(await page.locator('button:visible, label:visible').evaluateAll(items =>
      items.every(el => el.scrollWidth <= el.clientWidth + 1)))
    await page.screenshot({ path: dir + '/' + name + '.png', fullPage: true })
  }
  const waitForPose = id => page.locator('[data-ready="' + id + '"]').waitFor({ timeout: 15000 })
  const pose = async id => {
    await page.click('[data-pose="' + id + '"]')
    await waitForPose(id)
  }
  const view = id => page.click('[data-view="' + id + '"]')
  await page.goto(url)
  await waitForPose('seat')
  await capture('seat')
  const canvas = page.locator('canvas')
  const hero = await canvas.screenshot()
  const box = await canvas.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 98, y, { steps: 5 })
  await page.mouse.up()
  assert.ok(!hero.equals(await canvas.screenshot()), 'Orbit did not change render')
  await page.click('#reset')
  for (const angle of ['front', 'left', 'right', 'back', 'top']) {
    await view(angle)
    await capture('seat-' + angle)
  }
  await view('hero')
  await pose('rest')
  await capture('rest')
  const rest = await canvas.screenshot()
  for (const layer of ['Váy', 'Tay áo trái', 'Tay áo phải', 'Khăn', 'Tà dài', 'Tà ngắn']) await page.getByLabel(layer).uncheck()
  assert.ok(!rest.equals(await canvas.screenshot()))
  await capture('body')
  await pose('flex')
  await capture('flex')
  for (const id of ['wire', 'detail']) {
    const before = await canvas.screenshot()
    await page.click('#' + id)
    assert.ok(!before.equals(await canvas.screenshot()), id)
    await page.click('#' + id)
  }
  await pose('seat')
  await page.getByLabel('Ngai').uncheck()
  await capture('seat-no-throne')
  await page.getByLabel('Ngai').check()
  await page.setViewportSize({ width: 960, height: 720 })
  await capture('laptop')
  await page.setViewportSize({ width: 390, height: 844 })
  await capture('narrow')
  const gl = await canvas.evaluate(c => {
    const ctx = c.getContext('webgl2')
    return { lost: ctx.isContextLost(), error: ctx.getError() }
  })
  assert.deepEqual(gl, { lost: false, error: 0 })
  assert.deepEqual(errors, [])
  await page.route('**/seat.glb', route => route.fulfill({ status: 404 }))
  await page.reload()
  await waitForPose('error')
  assert.match(await page.getByRole('status').innerText(), /Không tải được mô hình/)
  await page.unroute('**/seat.glb')
  await page.getByText('Thử lại').click()
  await waitForPose('seat')
  const result = { chrome: browser.version(), gl, simulated404: 'recovered', poses: 3, views: 6 }
  await writeFile(dir + '/result.json', JSON.stringify(result, null, 2))
  console.log(result)
} finally {
  await browser?.close()
  await server.close()
}
