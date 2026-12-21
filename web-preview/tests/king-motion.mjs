import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const run = process.argv[2] || String(Date.now())
assert.match(run, /^[a-zA-Z0-9_-]+$/)
const tier = process.argv[3]
if (tier) assert.match(tier, /^(12|16|20)$/)
const dst = new URL('../../artifacts/' + (tier ? 'king-4d/' : 'king-4c/') + run + '/', import.meta.url)
await mkdir(new URL('../', dst), { recursive: true })
await mkdir(dst)
const dir = new URL('../../validation/latest/' + (tier ? 'king-4d/' + tier : 'king-4c') + '/', import.meta.url)
const report = JSON.parse(await readFile(new URL('motion.json', dir)))
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const path = label => fileURLToPath(new URL(label + '.png', dst))
try {
  const page = await browser.newPage({ viewport: { width: 1060, height: 810 } })
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  await page.goto(new URL('index.html?qa', dir).href, { timeout: 120000 })
  await page.waitForSelector('body[data-ready=king]', { timeout: 90000 })
  const canvas = page.locator('canvas')
  const seek = async f => page.evaluate(f => window.motionQA.seek(f), f)
  const shot = async (f, angle, tag = 'full') => {
    await page.selectOption('#view', String(angle))
    await canvas.screenshot({ path: path(String(f).padStart(4, '0') + '-' + tag + '-' + angle) })
  }
  const checks = {}
  for (const [id, frames] of Object.entries({
    Idle: [0,45], Shoulders: [107,133], Elbows: [183], Wrists: [259,285],
    Hands: [342,377,413], Posture: [437,463,470,480,488,496,504,529,580,592,601,633],
    Walk: [648,669,676,683,690,708,754], TurnLeft: [775,789,818,844],
    TurnRight: [865,879,908,934], Handle: [935,970,1000,1020,1055]
  })) {
    const [start, end] = report.clips[id]
    await page.selectOption('#clip', id)
    assert.equal(Number(await page.inputValue('#time')), start)
    for (const f of frames) {
      await seek(f)
      const expected = report.frames[f]
      if (expected) {
        const error = await page.evaluate(({ expected, parts }) => {
          let max = 0
          const model = window.motionQA.model
          for (const name of parts) {
            const node = model.getObjectByName(name)
            node.computeBoundingBox()
            const { min, max: high } = node.boundingBox.clone().applyMatrix4(node.matrixWorld)
            const xyz = [min.x, -high.z, min.y, high.x, -min.z, high.y]
            max = Math.max(max, ...expected[name].flat().map((v, i) => Math.abs(v - 1000 * xyz[i])))
          }
          return max
        }, { expected, parts: report.parts })
        assert.ok(error < .006, 'Bounds ' + f + ' ' + error)
        checks[f] = error
      }
      const views = [0,183,377,437,480,683,789,879,1000].includes(f) ? [0,45,90,180,270] : [0,90]
      if ([0,183,377].includes(f)) views.push('cuffL','cuffR')
      if ([0,437,480,496,669,683].includes(f)) views.push('hem','bottom')
      if ([183,259,342,377,437,463,470,480,601,935,970,1000,1020,1055].includes(f)) views.push('handR','palmR','grip')
      for (const angle of views) await shot(f, angle)
      if ([0,183,377,437,470,480,488,496,592,669,683,690,789,879].includes(f)) {
        for (const name of ['clothes','Crown','HairBeard','props']) await page.uncheck('#' + name)
        for (const angle of ([0,437,683].includes(f) ? [0,90,180,270] : [90])) await shot(f, angle, 'body')
        for (const name of ['clothes','Crown','HairBeard','props']) await page.check('#' + name)
      }
    }
    await seek(end)
    const [z, yaw, chair, sword] = await page.evaluate(() => {
      const node = name => window.motionQA.model.getObjectByName(name)
      const root = node('Root')
      return [root.position.z * 1000, 2 * Math.atan2(root.quaternion.y, root.quaternion.w),
        node('KingThroneMesh').visible, node('SwordMesh').visible]
    })
    assert.equal(chair, id === 'Posture')
    assert.equal(sword, id === 'Handle')
    if (id === 'Walk') assert.ok(Math.abs(z - 60) < .001)
    if (id.startsWith('Turn')) {
      assert.ok(Math.abs(z) < .001)
      assert.ok(Math.abs(yaw - (id === 'TurnLeft' ? 1 : -1) * Math.PI / 2) < .0001)
    }
    console.log(id, end, z, yaw)
  }
  await page.selectOption('#clip', 'Posture')
  await page.selectOption('#view', '45')
  await page.screenshot({ path: path('controls'), fullPage: true })
  for (const speed of ['1', '0.25']) {
    await page.selectOption('#speed', speed)
    for (const reverse of [false, true]) {
      await page.setChecked('#reverse', reverse)
      await seek(reverse ? 488 : 463)
      await page.click('#play')
      await page.waitForFunction(reverse => reverse ? +document.querySelector('#time').value < 473
        : +document.querySelector('#time').value > 477, reverse)
      await canvas.screenshot({ path: path('play-' + speed + '-' + reverse) })
      await page.click('#play')
    }
  }
  await page.click('#reset')
  assert.equal(await page.inputValue('#time'), '437')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.selectOption('#clip', 'Handle')
  await seek(1000)
  await page.screenshot({ path: path('mobile'), fullPage: true })
  assert.deepEqual(errors, [])
  await writeFile(new URL('browser.json', dst), JSON.stringify({ chrome: browser.version(), checks, errors }, null, 2))
} finally {
  await browser.close()
}
