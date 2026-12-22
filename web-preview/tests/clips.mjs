import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { serveFiles } from '../scripts/runtime.mjs'

const dir = fileURLToPath(new URL('../../artifacts/step0/clips/', import.meta.url))
const server = await serveFiles(0, dir)
const browser = await chromium.launch({ channel: 'chrome' })
const results = {}, errors = []
try {
  for (const piece of ['queen', 'king']) {
    const page = await browser.newPage({ viewport: { width: 960, height: 720 } })
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', msg => { if (msg.type() === 'warning') errors.push(msg.text()) })
    const models = []
    page.on('request', r => { if (r.url().endsWith('.glb')) models.push(r.url()) })
    const shot = name => page.screenshot({ path: dir + piece + '-' + name + '.png' })
    await page.goto('http://127.0.0.1:' + server.address().port + '/?piece=' + piece)
    await page.waitForFunction(() => window.lab || document.querySelector('output').value.includes('Đặt lại'))
    assert.ok(await page.evaluate(() => !!window.lab), await page.textContent('output'))
    assert.equal(await page.evaluate(() => lab.command({ confirmed: false, name: 'rise' })), false)
    assert.equal(await page.evaluate(() => lab.command({ confirmed: true, name: 'walk' })), false)
    await shot('seat')
    if (piece === 'queen') {
      for (const name of ['Palm_L', 'Palm_R', 'Lewis_L', 'Lewis_R']) {
        await page.selectOption('#cheek', name)
        await page.waitForFunction(n => lab.state().name === n && lab.state().time > 2.9, name)
        await shot(name)
        await page.waitForFunction(() => lab.state().phase === 'seat')
      }
    }
    await page.click('[data-clip=rise]')
    await page.waitForFunction(() => lab.state().phase === 'standing')
    assert.equal(await page.evaluate(() => lab.command({ confirmed: false, name: 'attach' })), false)
    assert.equal(await page.evaluate(() => lab.command({ confirmed: true, name: 'release' })), false)
    await page.click('#prop')
    assert.equal(await page.evaluate(() => lab.command({ confirmed: false, name: 'release' })), false)
    assert.ok(await page.evaluate(() => lab.orb.parent === lab.hand))
    await page.route('**/*-walk.json.gz', route => route.fulfill({ status: 404 }), { times: 1 })
    await page.click('[data-clip=walk]')
    await page.waitForFunction(() => document.querySelector('output').value.includes('404'))
    const start = await page.evaluate(() => lab.root.position.toArray())
    await page.click('[data-clip=walk]')
    await page.waitForFunction(() => lab.state().name === 'walk' && lab.state().time > 1.6)
    await page.selectOption('#speed', '0.25')
    await shot('walk')
    const before = await page.evaluate(() => lab.root.position.toArray())
    await page.click('[data-clip=turn]')
    await page.waitForFunction(() => lab.state().fade)
    await shot('fade')
    await page.waitForFunction(() => !lab.state().fade)
    await page.click('#pause')
    const handoff = await page.evaluate(() => {
      const xyz = () => lab.orb.getWorldPosition(lab.root.position.clone()).toArray()
      const p = xyz()
      document.querySelector('#prop').click()
      return { p, q: xyz(), root: lab.root.position.toArray(), held: lab.orb.parent === lab.hand }
    })
    assert.equal(handoff.held, false)
    const distance = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]))
    assert.ok(distance(handoff.p, handoff.q) < 1e-7)
    console.log({piece,start,before,handoff})
    assert.ok(distance(before, start) > 0.001 && distance(before, start) < 0.06)
    assert.ok(distance(before, handoff.root) < 0.01)
    await page.selectOption('#speed', '1')
    await page.click('#pause')
    await page.waitForFunction(() => lab.state().time > 2.95)
    await shot('turn')
    await page.click('[data-clip=walk]')
    await page.waitForFunction(() => lab.state().time < 1)
    await page.waitForFunction(() => lab.state().time >= 4)
    const end = await page.evaluate(() => lab.root.position.toArray())
    assert.ok(Math.abs(distance(end, handoff.root) - 0.06) < 0.0001)
    assert.ok(Math.abs(end[0] - handoff.root[0]) > 0.059)
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('mobile')
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    assert.equal(models.length, 1)
    results[piece] = { start, before, handoff, end, models, clips: await page.evaluate(() => [...lab.cache.keys()]) }
    await page.close()
  }
  assert.deepEqual(errors, [])
  await writeFile(dir + 'browser.json', JSON.stringify(results, null, 2))
  console.log(results)
} finally {
  await browser.close()
  server.close()
}
