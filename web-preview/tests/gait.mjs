import { angles, checkSoles, makeSheet, playback } from './player.mjs'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import validator from 'gltf-validator'
import { hash } from '../scripts/contract.mjs'
import { serve } from '../scripts/runtime.mjs'
import { samples } from './samples.mjs'

const dir = '../validation/latest/queen-gait/'
const clips = { Walk: [0, 120], TurnLeft: [121, 210], TurnRight: [211, 300] }
const lock = JSON.parse(await readFile('../assets/characters/queen/runtime.json'))
const source = hash(await readFile('../assets/characters/queen/model.blend'))
const report = {}
let channels
for (const lod of ['20', 'Master']) {
  const stem = dir + lod + '-gait'
  const info = JSON.parse(await readFile(stem + '.json'))
  const bytes = await readFile(stem + '.glb')
  assert.equal(hash(bytes), info.sha)
  assert.equal(info.source, source)
  assert.deepEqual(info.clips, clips)
  assert.deepEqual(info.clashes, {})
  assert.ok(info.flatSlipMm < 0.005)
  if (lod === '20') {
    assert.equal(Object.keys(info.flags).length, 301)
    assert.ok(Object.values(info.flags).every((row) => !row.Veil && !row.Body))
  }
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 3)))
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  assert.equal(gltf.nodes.filter((n) => n.skin != null).length, 8)
  assert.equal(gltf.skins[0].joints.length, 62)
  assert.equal(gltf.animations.length, 1)
  const tracks = samples(bytes)
  assert.equal(Object.keys(tracks).length, 186)
  if (channels) assert.deepEqual(tracks, channels)
  else channels = tracks
  if (lod === '20') {
    assert.equal(hash(await readFile(dir + 'normal.png')), lock.sha256['normal.png'])
    assert.ok(gltf.materials.some((m) => m.name === 'QueenIvory' && m.normalTexture))
  }
  report[lod] = { sha: info.sha, bytes: bytes.length, channels: Object.keys(tracks).length }
}

function checkMotion({ clip, max }) {
  const { draw, renderer, root, orbit, grid } = window.lab
  const pos = (name) => root.getObjectByName(name).getWorldPosition(grid.position.clone())
  const feet = () => ['Foot_L', 'Foot_R'].map((name) => pos(name).multiplyScalar(1000))
  draw(0)
  const rest = feet()
  const origin = grid.position.clone()
  const axis = origin.clone().set(0, 1, 0)
  const turn = { Walk: 0, TurnLeft: 1, TurnRight: -1 }[clip]
  let followError = 0
  for (const frame of [max * 0.25, max * 0.5, max * 0.75, max]) {
    draw(frame)
    const pixels = renderer.domElement.toDataURL()
    draw(frame)
    if (pixels !== renderer.domElement.toDataURL()) throw Error('Inconsistent skinned frame ' + frame)
    followError = Math.max(followError, pos('Root').setY(0).distanceTo(orbit.target.clone().setY(0)))
  }
  const end = feet()
  const errors = rest.map((foot, i) => {
    foot.applyAxisAngle(axis, (Math.PI * turn) / 2)
    if (!turn) foot.z += 60
    return end[i].distanceTo(foot)
  })
  return {
    endErrorMm: Math.max(...errors),
    cameraErrorMm: followError * 1000,
    gridShift: grid.position.distanceTo(origin),
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  }
}

const save = (name, png) => writeFile(dir + name + '.png', Buffer.from(png, 'base64'))
const server = await serve(0, 'gait')
const url = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
report.chrome = browser.version()
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 760 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (!r.ok()) errors.push(r.url())
  })
  await page.route('**/20-gait.glb', (r) => r.abort(), { times: 1 })
  await page.goto(url + '?clip=TurnRight&angle=90&zoom=legs&time=45&cloth=0&grid=0')
  await page.click('#status button')
  await page.waitForFunction(() => window.lab)
  for (const lod of ['20', 'Master']) {
    if (lod === 'Master') {
      await page.selectOption('#lod', lod)
      await page.waitForURL((url) => url.searchParams.get('lod') === 'Master')
      await page.waitForFunction(() => window.lab)
    }
    assert.equal(await page.inputValue('#time'), '45')
    assert.equal(await page.inputValue('#clip'), 'TurnRight')
    assert.equal(
      await page.evaluate(() => lab.grid.visible || lab.root.getObjectByName('Skirt').visible),
      false,
    )
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.screenshot({ path: dir + 'mobile-' + lod + '.png' })
    await page.setViewportSize({ width: 1024, height: 760 })
    await page.check('#grid')
    report[lod].soleErrorMm = await page.evaluate(checkSoles)
    for (const [clip, [first, last]] of Object.entries(clips)) {
      const max = last - first
      const stem = lod + '-' + clip
      await page.selectOption('#clip', clip)
      await page.selectOption('#zoom', 'all')
      await page.check('#cloth')
      await page.click('#reset')
      const result = await page.evaluate(checkMotion, { clip, max })
      assert.ok(result.endErrorMm < 0.01 && result.cameraErrorMm < 0.001, JSON.stringify(result))
      assert.equal(result.gridShift, 0)
      if (lod === '20')
        assert.equal(
          result.triangles,
          Object.values(lock.triangles).reduce((a, b) => a + b),
        )
      await page.evaluate(makeSheet)
      await save('c-' + stem, await page.evaluate(angles, Math.round(max / 2)))
      for (const speed of ['1', '.25']) {
        await page.selectOption('#speed', speed)
        await page.selectOption('#zoom', speed === '1' ? 'all' : 'legs')
        await page.selectOption('#angle', speed === '1' ? '45' : clip === 'Walk' ? '90' : '0')
        if (speed === '1') await page.check('#cloth')
        else await page.uncheck('#cloth')
        for (const dir of [1, -1]) {
          await page.evaluate(makeSheet)
          const { image, ...data } = await page.evaluate(playback, { max, dir, speed })
          await save('play-' + stem + '-' + speed + '-' + dir, image)
          assert.equal(data.frames.length, 10)
          assert.ok(data.frames.every((f, i, a) => !i || (f - a[i - 1]) * dir > 0))
          if (speed === '1') assert.equal(data.end, dir > 0 ? max : 0)
          result[speed + '/' + dir] = data
          await page.click('#reverse')
        }
      }
      report[lod][clip] = result
      console.log(stem, result.endErrorMm, 'mm')
    }
    await page.uncheck('#grid')
    await page.locator('#time').press('Home')
    await page.locator('#time').press('ArrowRight')
    assert.equal(await page.inputValue('#time'), '1')
    await page.evaluate(() => lab.draw(45))
  }
  assert.deepEqual(errors, [])
  await writeFile(dir + 'browser.json', JSON.stringify(report, null, 2))
} finally {
  await browser.close()
  server.close()
}
