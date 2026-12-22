import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
const dir = new URL('../../artifacts/step0/normal/20/', import.meta.url)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1140, height: 760 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(new URL('index.html?qa', dir).href)
  await page.waitForSelector('body[data-ready=king]')
  for (const [file, views] of [['full', ['0', '45', '90', '180', '270']], ['detail', ['face', 'torso', 'back']]]) {
    const png = await page.evaluate(views => {
      const source = document.querySelector('canvas'), sheet = document.createElement('canvas')
      const size = views.length === 3 ? 400 : 260
      sheet.width = size * views.length
      sheet.height = 2 * size
      const ctx = sheet.getContext('2d')
      for (const [i, view] of views.entries()) {
        const menu = document.querySelector('#view')
        menu.value = view
        if (menu.value !== view) throw Error(view)
        menu.dispatchEvent(new Event('change'))
        window.motionQA.seek(0)
        for (const j of [0, 1]) {
          const toggle = document.querySelector('#normal')
          toggle.checked = !!j
          toggle.dispatchEvent(new Event('change'))
          const w = Math.min(source.width, source.height)
          ctx.drawImage(source, (source.width - w) / 2, (source.height - w) / 2, w, w, size * i, size * j, size, size)
        }
      }
      return sheet.toDataURL().split(',')[1]
    }, views)
    await writeFile(new URL(file + '.png', dir), Buffer.from(png, 'base64'))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
