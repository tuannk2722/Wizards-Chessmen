import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const dir = '../validation/latest/queen-bind/'
const report = JSON.parse(await readFile(dir + 'measurements.json'))
for (const key of ['T', 'A']) {
  const rows = report.candidates[key]
  for (const test of Object.keys(report.loads)) {
    const samples = rows.filter(row => row.test === test)
    assert.equal(samples.length, test === 'horizontal' ? 1 : report.steps)
    for (const row of samples) assert.deepEqual(row.intersections, {}, key + ' / ' + test + ' / ' + row.step)
  }
  assert.deepEqual(report.failedSamples[key], rows.filter(r => Object.keys(r.intersections).length).map(r => r.frame))
}
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 820 } })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push('External dependency ' + request.url())
  })
  const capture = async name => {
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.screenshot({ path: dir + name + '.png', fullPage: true })
  }
  await page.goto(pathToFileURL(dir + 'index.html').href + '#qa')
  await page.locator('[data-ready]').waitFor({ timeout: 20000 })
  const maxErrorMm = Number(await page.locator('body').getAttribute('data-error-mm'))
  console.log(browser.version(), { maxErrorMm })
  assert.ok(maxErrorMm < .001)
  await capture('bind')
  await page.selectOption('#test', 'stand')
  await capture('stand')
  await page.click('#detail')
  for (const view of ['0', '45', '90', '-90', '180']) {
    await page.selectOption('#view', view)
    await capture('shoulder-' + view)
  }
  await page.selectOption('#view', '0')
  for (const step of [2, 4, 5]) {
    await page.locator('#step').evaluate((slider, value) => {
      slider.value = value
      slider.dispatchEvent(new Event('input'))
    }, step)
    await capture('lower-' + step)
  }
  await page.selectOption('#test', 'seat')
  await capture('seat-close')
  await page.click('#reset')
  assert.equal(await page.getAttribute('#detail', 'aria-pressed'), 'false')
  await page.uncheck('#clothes')
  await capture('seat-body')
  await page.selectOption('#test', 'raise')
  await capture('raise-body')
  await page.check('#clothes')
  await page.selectOption('#test', 'seat')
  for (const view of ['0', '45', '90', '-90', '180']) {
    await page.selectOption('#view', view)
    await capture('seat-' + view)
  }
  await page.selectOption('#test', 'elbow')
  await page.selectOption('#view', '0')
  await capture('elbow')
  for (const speed of ['1', '.25']) {
    await page.selectOption('#speed', speed)
    await page.click('#play')
    await page.waitForFunction(() => Number(document.querySelector('#step').value) < 5)
    await page.click('#play')
  }
  await page.check('#dots')
  await page.selectOption('#test', 'diagonal')
  await page.setViewportSize({ width: 390, height: 844 })
  await capture('mobile')
  assert.deepEqual(errors, [])
  await writeFile(dir + 'browser.json', JSON.stringify({ chrome: browser.version(), maxErrorMm, errors }))
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
