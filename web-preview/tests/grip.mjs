import { samples } from './samples.mjs'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import validator from 'gltf-validator'
import { hash } from '../scripts/contract.mjs'
import { serve } from '../scripts/runtime.mjs'

const dir = '../validation/latest/queen-grip/'
const server = await serve(0, 'grip')
const url = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = [],
  report = { chrome: browser.version() }

// Whole-body triangle hits alone cannot distinguish a pinch from two
// fingers resting against the same side, or a rod floating off the palm.
function checkGrasp(info, name, frame, t) {
  if (!['Ball', 'Box', 'Rod'].includes(name)) return
  const { gapsMm: gaps, padCosine, padXmm } = info.grasp[frame]
  const label = name + ' frame ' + frame
  const deepest = Math.min(...Object.values(gaps))
  assert.ok(deepest >= -0.2, label + ' excessive penetration ' + deepest)
  if (t <= 35 || t >= 96) assert.ok(deepest > 0, label + ' unexpected contact')
  if (name !== 'Rod') {
    for (const region of ['Hand', 'Middle', 'Ring', 'Little'])
      assert.ok(gaps[region] > 0, label + ' touches ' + region)
  }
  if (t < 58 || t > 79) return
  const required =
    name === 'Rod' ? ['Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little'] : ['ThumbPad', 'IndexPad']
  for (const region of required)
    assert.ok(gaps[region] <= 0, label + ' gap at ' + region + ' ' + gaps[region])
  if (name !== 'Rod') assert.ok(padCosine < -0.7, label + ' pads not opposed')
  if (name === 'Box') assert.ok(padXmm[0] < -0.75 && padXmm[1] > 0.75, label + ' wrong faces')
}

try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 760 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (!r.ok()) errors.push(r.url())
  })
  await page.route('**/20-grip.glb', (r) => r.abort(), { times: 1 })
  await page.goto(url)
  await page.click('#status button')
  await page.waitForFunction(() => window.lab)
  let clips, tracks
  for (const lod of ['20', 'Master']) {
    const stem = lod + '-grip'
    const bytes = await readFile(dir + stem + '.glb')
    const info = JSON.parse(await readFile(dir + stem + '.json'))
    assert.equal(hash(bytes), info.sha)
    assert.equal(info.source, hash(await readFile('../assets/characters/queen/model.blend')))
    const { issues } = await validator.validateBytes(bytes)
    assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages.slice(0, 3)))
    assert.equal(info.poses.length, 10)
    assert.equal(Object.keys(info.clips).length, 8)
    const { maxPropScaleError, maxSegmentDeltaMm, frames } = info.sizes
    assert.equal(Object.keys(frames).length, info.clips.Throne[1] + 1)
    assert.ok(maxPropScaleError < 1e-5 && maxSegmentDeltaMm < 0.001)
    for (const [name, [start, end]] of Object.entries(info.clips)) {
      for (let f = start; f <= end; f++) {
        checkGrasp(info, name, f, f - start)
        const section = frames[f].widthRatio
        assert.equal(Object.keys(section).length, 20)
        for (const side of ['L', 'R']) {
          for (const band of [0, 1]) {
            const ratio = section['Thumb_' + side + '_' + band]
            // Reject the former 16-25% ballooning at the base of the thumb.
            assert.ok(Math.abs(ratio - 1) < 0.1, name + ' thumb ' + side + ' frame ' + f + ' ratio ' + ratio)
          }
        }
      }
    }
    const channels = samples(bytes)
    assert.equal(Object.keys(channels).length, 193)
    if (clips) {
      assert.deepEqual(info.clips, clips)
      assert.deepEqual(channels, tracks)
    } else {
      tracks = channels
      for (const [name, [start, end]] of Object.entries(info.clips)) {
        if (name === 'Hands') continue
        assert.ok(!info.contacts[start] && !info.contacts[end], name + ' release')
        for (let t = 58; t <= 79; t++)
          assert.ok(info.contacts[start + t]?.['Body/Probe'], name + ' hold ' + t)
      }
      for (const hits of Object.values(info.contacts)) assert.deepEqual(Object.keys(hits), ['Body/Probe'])
    }
    clips = info.clips
    await page.goto(url + '?lod=' + lod + '&clip=Throne')
    await page.waitForFunction(() => window.lab)
    const data = await page.evaluate(() => {
      const { root, renderer, draw } = lab
      const holder = root.getObjectByName('ThroneRoot')
      const p = holder.position.clone()
      let distance = 0
      for (const f of [0, 20, 39, 60, 70, 90, 110, 120]) {
        draw(f)
        distance = Math.max(distance, holder.position.distanceTo(p))
      }
      draw(60)
      return { distance, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }
    })
    assert.ok(data.distance < 1e-6)
    // Redrawing the same pose must not change its silhouette.
    const stable = await page.evaluate(() => {
      const { draw, renderer } = lab
      for (const frame of [25, 60, 88]) {
        draw(frame)
        const first = renderer.domElement.toDataURL()
        draw(frame)
        if (first !== renderer.domElement.toDataURL()) return false
      }
      return true
    })
    assert.ok(stable, 'Inconsistent skinned frame')
    report[lod] = { ...data, warnings: issues.numWarnings, bytes: bytes.length }
    for (const clip of Object.keys(clips)) {
      await page.selectOption('#clip', clip)
      await page.selectOption('#zoom', 'left')
      const samples =
        clip === 'Hands'
          ? info.poses.map((_, i) => [24 * (i + 1), 35])
          : [
              [25, 50],
              [39, 50],
              [50, 50],
              [60, 50],
              [68, -65],
              [79, 90],
              [88, -65],
              [98, 50],
            ]
      if (['Ball', 'Box', 'Rod'].includes(clip)) samples.push([60, 'thumb'], [60, 'axis'])
      const png = await page.evaluate((list) => {
        const sheet = document.createElement('canvas')
        sheet.width = 5 * 240
        sheet.height = 2 * 240
        const c = sheet.getContext('2d'),
          src = lab.renderer.domElement
        list.forEach(([f, a], i) => {
          const angle = document.querySelector('#angle')
          if (![...angle.options].some((option) => option.value === String(a))) angle.add(new Option(a, a))
          angle.value = a
          lab.view()
          lab.draw(f)
          const w = Math.min(src.width, src.height)
          c.drawImage(
            src,
            (src.width - w) / 2,
            (src.height - w) / 2,
            w,
            w,
            240 * (i % 5),
            240 * Math.floor(i / 5),
            240,
            240,
          )
        })
        return sheet.toDataURL().split(',')[1]
      }, samples)
      await writeFile(dir + 'c-' + lod + '-' + clip + '.png', Buffer.from(png, 'base64'))
      if (clip === 'Hands') await page.selectOption('#pose', '72')
    }
    for (const side of ['left', 'right']) {
      await page.selectOption('#zoom', side)
      await page.selectOption('#angle', 'thumb')
      await page.evaluate(() => lab.draw(60))
      await page.screenshot({ path: dir + 'thumb-' + lod + '-' + side + '.png' })
    }
    await page.selectOption('#angle', '45')
    await page.evaluate(() => lab.draw(60))
    await page.screenshot({ path: dir + 'right-' + lod + '.png' })
    await page.selectOption('#zoom', 'all')
    for (const angle of ['0', '45', '90', '-90', '180', '270']) {
      await page.selectOption('#angle', angle)
      await page.evaluate(() => lab.draw(60))
      await page.screenshot({ path: dir + 'full-' + lod + '-' + angle + '.png' })
    }
    await page.uncheck('#cloth')
    assert.equal(await page.evaluate(() => lab.root.getObjectByName('Sleeve_L').visible), false)
    await page.selectOption('#angle', '90')
    await page.screenshot({ path: dir + 'bare-' + lod + '.png' })
    await page.check('#cloth')
    await page.selectOption('#angle', '45')
    await page.click('#reset')
    for (const speed of ['1', '.25']) {
      await page.selectOption('#speed', speed)
      for (const direction of [1, -1]) {
        await page.evaluate((d) => lab.draw(d === 1 ? 0 : 119), direction)
        await page.click('#play')
        const times = await page.evaluate(
          async (ms) => {
            let t = performance.now(),
              start = t
            const gaps = []
            while (t - start < ms) {
              const next = await new Promise(requestAnimationFrame)
              gaps.push(next - t)
              t = next
            }
            return gaps.slice(2).sort((a, b) => a - b)
          },
          speed === '1' ? 3940 : 15700,
        )
        await page.click('#play')
        const frame = +(await page.inputValue('#time'))
        assert.ok(direction === 1 ? frame > 60 || frame < 8 : frame < 60 || frame > 112, frame)
        report[lod][speed + '/' + direction] = {
          frames: times.length,
          p95: times[Math.floor(times.length * 0.95)],
          end: frame,
        }
        await page.click('#reverse')
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.setViewportSize({ width: 1024, height: 760 })
  }
  assert.deepEqual(errors, [])
  await writeFile(dir + 'browser.json', JSON.stringify(report, null, 2))
  console.log(report)
} finally {
  await browser.close()
  server.close()
}
