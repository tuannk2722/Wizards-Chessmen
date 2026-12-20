import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import validator from 'gltf-validator'
import { hash } from '../scripts/contract.mjs'
import { serve } from '../scripts/runtime.mjs'
import { samples } from './samples.mjs'
import { angles, checkSoles, makeSheet, playback } from './player.mjs'

const dir = '../validation/latest/queen-lift/'
const clips = { LiftLeft: [0, 240], LiftRight: [241, 481] }
const lock = JSON.parse(await readFile('../assets/characters/queen/runtime.json'))
const source = hash(await readFile('../assets/characters/queen/model.blend'))
const throneSource = hash(await readFile('../assets/props/throne/model.blend'))
const report = {}
let channels
for (const lod of ['20', 'Master']) {
  const stem = dir + lod + '-lift'
  const info = JSON.parse(await readFile(stem + '.json'))
  const bytes = await readFile(stem + '.glb')
  assert.equal(hash(bytes), info.sha)
  assert.equal(info.source, source)
  assert.equal(info.throneSource, throneSource)
  assert.deepEqual(info.clips, clips)
  assert.deepEqual(info.clashes, {})
  assert.equal(info.feet.length, 482)
  assert.equal(info.throne.length, 482)
  assert.equal(info.clearanceMm.length, 482)
  for (const [frame, hits] of Object.entries(info.flags))
    for (const layer of ['Veil', 'Sleeve_L', 'Sleeve_R', 'Drape', 'Skirt', 'Fold'])
      assert.ok(!hits[layer], 'Self-intersection ' + layer + ' at ' + frame)
  for (const [start, end] of Object.values(clips)) {
    for (let f = start; f <= end; f++) {
      const t = f - start
      if (t >= 58 && t <= 182) assert.ok(info.contacts[f]?.L && info.contacts[f]?.R)
      if (t < 37 || t > 213) assert.ok(!info.contacts[f])
      const base = info.clearanceMm[f]
      if (t <= 62 || t >= 178) assert.ok(Math.abs(base) < 0.001)
      else assert.ok(base > 0)
    }
  }
  assert.ok(info.flatSlipMm < 0.005 && info.maxSlipMm < 0.02)
  assert.ok(info.sizes.maxPropScaleError < 1e-5 && info.sizes.maxSegmentDeltaMm < 0.001)
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 3)))
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  assert.equal(gltf.nodes.filter((n) => n.skin != null).length, 8)
  assert.equal(gltf.skins[0].joints.length, 62)
  assert.equal(gltf.animations.length, 1)
  const prop = gltf.nodes.find((n) => n.name === 'ThroneRoot')
  assert.deepEqual(prop.children.map((i) => gltf.nodes[i].name).sort(), ['Grip_L', 'Grip_R', 'ThroneMesh'])
  const tracks = samples(bytes)
  assert.ok(tracks['ThroneRoot/rotation'] && tracks['ThroneRoot/translation'])
  assert.equal(Object.keys(tracks).length, 188)
  if (channels) assert.deepEqual(tracks, channels)
  else channels = tracks
  if (lod === '20') {
    assert.equal(hash(await readFile(dir + 'normal.png')), lock.sha256['normal.png'])
    assert.ok(gltf.materials.some((m) => m.name === 'QueenIvory' && m.normalTexture))
  }
  report[lod] = { sha: info.sha, bytes: bytes.length, channels: Object.keys(tracks).length }
}

function inspectCarry(clip) {
  const { root, info, mixer, animations, renderer, grid, draw } = window.lab
  const prop = root.getObjectByName('ThroneRoot')
  const [start, end] = info.clips[clip]
  const locked = new Map()
  const local = (node) => prop.worldToLocal(node.getWorldPosition(prop.position.clone())).multiplyScalar(1000)
  let posErrorMm = 0,
    rotErrorRad = 0,
    slipMm = 0
  for (let f = start; f <= end; f++) {
    const t = f - start
    mixer.setTime(Math.min(f / 30, animations[0].duration - 1e-6))
    root.updateMatrixWorld(true)
    const [x, y, z, w, qx, qy, qz] = info.throne[f]
    const pos = prop.getWorldPosition(prop.position.clone()).multiplyScalar(1000)
    const rot = prop.getWorldQuaternion(prop.quaternion.clone()).normalize()
    // Rotate the Blender basis X,Y,Z to glTF X,-Z,Y for both the point and quaternion vector.
    posErrorMm = Math.max(posErrorMm, pos.distanceTo(pos.clone().set(x, z, -y)))
    rotErrorRad = Math.max(rotErrorRad, rot.angleTo(rot.clone().set(qx, qz, -qy, w).normalize()))
    if (!(posErrorMm < 0.005 && rotErrorRad < 0.0001)) throw Error('Throne mismatch at ' + f)
    if (t <= 62 || t >= 178) {
      const sign = clip === 'LiftLeft' ? 1 : -1
      const target = t <= 62 ? [0, 0, 40] : [sign * 40, 0, 0]
      if (pos.distanceTo(pos.clone().set(...target)) > 0.005) throw Error('Unstable base at ' + f)
    }
    if (t === 120 && pos.y < 5) throw Error('Throne not raised')
    for (const side of ['L', 'R']) {
      const hand = root.getObjectByName('Hand_' + side)
      if (t >= 58 && t <= 182) {
        const socket = local(root.getObjectByName('Grip_' + side))
        hand.traverse((bone) => {
          const rel = local(bone).sub(socket)
          if (t === 58) locked.set(bone, rel)
          slipMm = Math.max(slipMm, rel.distanceTo(locked.get(bone)))
          if (!(slipMm < 0.02)) throw Error('Grip slip ' + bone.name + ' at ' + f + ', mm ' + slipMm)
        })
      }
      if (t === 240 && local(hand).distanceTo(local(root.getObjectByName('Grip_' + side))) < 12)
        throw Error('Wrist still on throne')
    }
  }
  if (locked.size !== 32) throw Error('Missing finger joints')
  for (const t of [0, 58, 120, 178, 240]) {
    draw(t)
    const pixels = renderer.domElement.toDataURL()
    draw(t)
    if (pixels !== renderer.domElement.toDataURL()) throw Error('Inconsistent frame ' + t)
  }
  return {
    posErrorMm,
    rotErrorRad,
    slipMm,
    gridShift: grid.position.length(),
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  }
}

function contacts({ side, sign }) {
  document.querySelector('#zoom').value = side
  for (const [frame, angle] of [
    [31, 0],
    [39, 'top'],
    [58, 45 * sign],
    [74, 'cuff'],
    [86, 0],
    [120, 'top'],
    [158, 90 * sign],
    [178, 45 * sign],
    [188, 'top'],
    [204, 90 * sign],
  ]) {
    document.querySelector('#angle').value = angle
    lab.view()
    lab.draw(frame)
    capture()
  }
  return png()
}

const save = (name, png) => writeFile(dir + name + '.png', Buffer.from(png, 'base64'))
const server = await serve(0, 'lift')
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
  await page.route('**/20-lift.glb', (r) => r.abort(), { times: 1 })
  await page.goto(url + '?clip=LiftRight&time=120&zoom=hands&angle=top&grid=0')
  await page.click('#status button')
  await page.waitForFunction(() => window.lab)
  for (const lod of ['20', 'Master']) {
    if (lod === 'Master') {
      await page.selectOption('#lod', lod)
      await page.waitForURL((url) => url.searchParams.get('lod') === 'Master')
      await page.waitForFunction(() => window.lab)
    }
    assert.equal(await page.inputValue('#time'), '120')
    assert.equal(await page.inputValue('#clip'), 'LiftRight')
    assert.equal(await page.inputValue('#zoom'), 'hands')
    assert.equal(await page.evaluate(() => lab.grid.visible), false)
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.screenshot({ path: dir + 'mobile-' + lod + '.png' })
    await page.selectOption('#phase', '58')
    assert.equal(await page.inputValue('#time'), '58')
    await page.uncheck('#throne')
    assert.equal(await page.evaluate(() => lab.root.getObjectByName('ThroneRoot').visible), false)
    await page.check('#throne')
    await page.setViewportSize({ width: 1024, height: 760 })
    await page.check('#grid')
    report[lod].soleErrorMm = await page.evaluate(checkSoles)
    for (const clip of Object.keys(clips)) {
      const stem = lod + '-' + clip
      const sign = clip === 'LiftLeft' ? 1 : -1
      await page.selectOption('#clip', clip)
      await page.selectOption('#zoom', 'all')
      await page.check('#cloth')
      await page.click('#reset')
      const result = await page.evaluate(inspectCarry, clip)
      assert.equal(result.gridShift, 0)
      if (lod === '20')
        assert.equal(result.triangles, 6900 + Object.values(lock.triangles).reduce((a, b) => a + b))
      await page.evaluate(makeSheet)
      await save('c-' + stem, await page.evaluate(angles, 120))
      await page.check('#cloth')
      for (const side of ['left', 'right']) {
        await page.evaluate(makeSheet)
        await save(side + '-' + stem, await page.evaluate(contacts, { side, sign }))
      }
      for (const speed of ['1', '.25']) {
        await page.selectOption('#speed', speed)
        await page.selectOption('#zoom', speed === '1' ? 'all' : 'hands')
        await page.selectOption('#angle', speed === '1' ? 'side' : 'top')
        for (const dir of [1, -1]) {
          await page.evaluate(makeSheet)
          const center = speed === '1' ? 120 : dir === 1 ? 60 : 182
          const { image, ...data } = await page.evaluate(playback, {
            max: 240,
            dir,
            speed,
            center,
            slowSpan: 32,
          })
          await save('play-' + stem + '-' + speed + '-' + dir, image)
          assert.equal(data.frames.length, 10)
          assert.ok(data.frames.every((f, i, a) => !i || (f - a[i - 1]) * dir > 0))
          if (speed === '1') assert.equal(data.end, dir > 0 ? 240 : 0)
          result[speed + '/' + dir] = data
          await page.click('#reverse')
        }
      }
      report[lod][clip] = result
      console.log(stem, result.slipMm, 'mm')
    }
    await page.uncheck('#grid')
    await page.locator('#time').press('Home')
    await page.locator('#time').press('ArrowRight')
    assert.equal(await page.inputValue('#time'), '1')
    await page.selectOption('#phase', '120')
  }
  assert.deepEqual(errors, [])
  await writeFile(dir + 'browser.json', JSON.stringify(report, null, 2))
} finally {
  await browser.close()
  server.close()
}
