import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = new URL('../../validation/latest/king-4d/', import.meta.url)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 920 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url()))
  await page.goto(new URL('index.html', root).href)
  assert.equal(await page.locator('#rows tr').count(), 18)
  await page.selectOption('#mode', '')
  assert.equal(await page.locator('#rows tr').count(), 44)
  await page.selectOption('#quality', 'high')
  assert.equal(await page.locator('#rows tr').count(), 6)
  await page.selectOption('#quality', '')
  const buttons = page.locator('#angles button')
  assert.equal(await buttons.count(), 10)
  for (const button of await buttons.all()) {
    await button.click()
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    assert.equal(await page.locator('img').count(), 4)
    const links = await page.locator('a').evaluateAll((a) => a.map((link) => link.href))
    await Promise.all(links.map((url) => access(fileURLToPath(url))))
  }
  await buttons.first().click()
  const run = await page.evaluate(() => JSON.parse(document.getElementById('data').textContent).run)
  assert.match(run, /^[\w-]+$/)
  await page.selectOption('#mode', 'board')
  await page.screenshot({
    path: fileURLToPath(new URL('../../../artifacts/king-4d/' + run + '/review.png', root)),
  })
  await page.locator('#rows a').first().click()
  await page.waitForFunction(() => window.lab?.count === 32)
  await page.locator('a[href="../index.html"]').click()
  await page.waitForSelector('#images img')
  await page.locator('a[href="20/index.html#Posture"]').click()
  await page.waitForSelector('[data-ready=king]')
  assert.equal(await page.inputValue('#clip'), 'Posture')
  assert.deepEqual(errors, [])
  console.log('4D · 40 ảnh, 44 phép đo, liên kết và điều hướng OK')
} finally {
  await browser.close()
}
