import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
const take = process.argv[2]
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const dir = new URL('../../artifacts/knight-motion/' + take + '/', import.meta.url)
const out = new URL('chrome/', dir)
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } })
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text())
      errors.push(m.text())
    }
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await page.goto(new URL('index.html', dir).href, { timeout: 90000 })
  await page.waitForSelector('[data-ready="mounted"]', { timeout: 60000 })
  if (process.argv.includes('--film')) {
    await capture(page)
    assert.deepEqual(errors, [])
  } else {
    await mkdir(out)
    const canvas = page.locator('canvas')
    async function shot(name, full = false) {
      const data = full ? await page.screenshot() : await canvas.screenshot()
      await writeFile(new URL(name + '.png', out), data)
    }
    const seek = (f) =>
      page.locator('#pose').evaluate((e, t) => {
        e.value = t
        e.dispatchEvent(new Event('input'))
      }, f)
    const times = [
      [6, 13, 19, 30],
      [18, 31, 51, 66],
      [22, 28, 33, 43],
      [15, 26, 74, 83],
      [47, 50, 53, 64],
      [8, 15, 25, 36]
    ]
    const play = []
    await shot('start', true)
    for (const [i, frames] of times.entries()) {
      await page.selectOption('#clip', { index: i })
      await page.selectOption('#view', '90')
      await page.check('#compare')
      for (const f of frames) {
        await seek(f)
        await shot('pair' + i + '-' + f, true)
      }
      await page.uncheck('#compare')
      await seek(frames[2])
      for (const view of [
        '0',
        '315',
        '180',
        '270',
        'board',
        'feet',
        'seat',
        'sole',
        'grip',
        'shield',
        'under'
      ]) {
        await page.selectOption('#view', view)
        await shot(i + '-' + view)
      }
      await page.selectOption('#view', '315')
      await page.uncheck('#loop')
      const last = Number(await page.getAttribute('#pose', 'max'))
      for (const speed of ['1', '.25', '-.25', '-1']) {
        await page.selectOption('#speed', speed)
        const start = +speed > 0 ? 0 : last
        await seek(start)
        await page.click('#play')
        await page.waitForFunction(
          ([start, sign]) => (Number(document.getElementById('pose').value) - start) * sign >= 2,
          [start, Math.sign(+speed)]
        )
        await page.click('#play')
        play.push([i, speed, await page.inputValue('#pose')])
      }
    }
    await page.check('#bones')
    await shot('bones')
    await page.uncheck('#all')
    await page.locator('#layers label').filter({ hasText: 'Ngựa' }).click()
    await shot('horse')
    await page.click('#reset')
    assert.equal(await page.textContent('#count'), '12 / 12')
    await page.reload()
    await page.waitForSelector('[data-ready="mounted"]', { timeout: 60000 })
    await writeFile(
      new URL('result.json', out),
      JSON.stringify({ browser: browser.version(), errors, play }, null, 2)
    )
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}

async function capture(page) {
  await page.setViewportSize({ width: 1250, height: 735 })
  const out = new URL('film/', dir)
  await mkdir(out)
  let index = 0
  for (let i = 0; i < 6; i++) {
    await page.selectOption('#clip', { index: i })
    await page.selectOption('#view', ['45', '90', '90', '90', '45', '45'][i])
    const last = +(await page.locator('#pose').getAttribute('max'))
    for (let f = 0; f <= last; f++) {
      const data = await page.evaluate((t) => {
        const slider = document.getElementById('pose')
        slider.value = t
        slider.dispatchEvent(new Event('input'))
        const canvas = document.querySelector('canvas')
        const layer = document.createElement('canvas')
        layer.width = 960
        layer.height = 590
        const g = layer.getContext('2d')
        const sky = g.createLinearGradient(0, 0, 0, 590)
        sky.addColorStop(0, '#101f23')
        sky.addColorStop(1, '#375157')
        g.fillStyle = sky
        g.fillRect(0, 0, 960, 590)
        g.drawImage(canvas, 0, 0, 960, 590)
        g.fillStyle = '#f6d69d'
        g.font = 'bold 17px Segoe UI'
        g.fillText(document.getElementById('clip').selectedOptions[0].text, 22, 34)
        g.fillText(document.getElementById('refLabel').textContent, 503, 34)
        g.font = '16px Segoe UI'
        g.fillStyle = '#d3e4e0'
        g.fillText('Mã   /   ' + document.getElementById('number').textContent, 22, 566)
        g.fillText('horse.glb', 503, 566)
        return layer.toDataURL('image/jpeg', 0.96).split(',')[1]
      }, f)
      await writeFile(new URL(String(index++).padStart(4, '0') + '.jpg', out), Buffer.from(data, 'base64'))
    }
    console.log(i, index)
  }
}
