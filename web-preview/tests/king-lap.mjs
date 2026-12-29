import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const [take, level, run] = process.argv.slice(2)
for (const id of [take, run]) assert.match(id ?? '', /^[a-z0-9-]+$/)
assert.ok(['master', 'm2'].includes(level))
const dir = new URL(`../../artifacts/king-lap/${take}/${level}/`, import.meta.url)
const out = new URL(run + '/', dir)
const { sizeMm } = JSON.parse(await readFile(new URL('checks.json', dir)))
await mkdir(out)
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 940 } })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) })
  await page.goto(new URL('index.html', dir).href)
  await page.waitForSelector('body[data-ready="king"]')
  const mm = JSON.parse(await page.locator('#stats').getAttribute('data-mm'))
  assert.ok(sizeMm.every((n, i) => Math.abs(n - mm[i]) < .001))
  const shot = async (id, tag = id) => {
    await page.selectOption('#view', id)
    await page.locator('canvas').screenshot({ path: fileURLToPath(new URL(tag + '.png', out)) })
  }
  await page.screenshot({ path: fileURLToPath(new URL('page.png', out)) })
  for (const id of ['0', '90', '180', '270', 'three', 'lap', 'grip', 'support', 'under', 'cuffR', 'cuffL', 'hem', 'bottom']) await shot(id)
  await page.check('#colors')
  await shot('lap', 'layers')
  for (const id of ['mantle', 'mantleR', 'mantleL']) await shot(id)
  await page.uncheck('#Cloak')
  await shot('mantle', 'sleeves')
  await page.check('#Cloak')
  await page.uncheck('#colors')
  for (const name of ['SwordMesh', 'ScabbardMesh', 'Body', 'Sleeve_L', 'Sleeve_R', 'Cloak', 'Tunic', 'Belt']) await page.uncheck('#' + name)
  await shot('folds')
  await page.click('#reset')
  await page.uncheck('#clothes')
  await page.uncheck('#KingThroneMesh')
  await shot('0', 'body')
  await shot('90', 'body-side')
  await page.click('#reset')
  assert.equal(await page.locator('#layers :checked').count(), 12)
  assert.equal(await page.locator('#view').inputValue(), '0')
  assert.deepEqual(errors, [])
  await writeFile(new URL('result.json', out), JSON.stringify({ chrome: browser.version(), mm, errors }, null, 2))
} finally {
  await browser.close()
}
