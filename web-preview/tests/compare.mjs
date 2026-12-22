import assert from 'node:assert/strict'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'node:url'

const dir = new URL('../../artifacts/stage5/compare/', import.meta.url)
const out = new URL('run-' + Date.now() + '/', dir)
await mkdir(out)
console.log(fileURLToPath(out))
const onlyCheek = process.argv.includes('--cheek-only')
const source = onlyCheek ? {} : JSON.parse(await readFile(new URL('blender.json', dir)))
const inventory = JSON.parse(await readFile(new URL('inventory.json', dir)))
const cheek = !!inventory['20-cheek']
if (onlyCheek) assert.ok(cheek, 'Build with --cheek first')
const reports = {}
if (cheek) for (const level of ['20', 'Master'])
  reports[level + '-cheek'] = JSON.parse(await readFile(new URL('../cheek/' + level + '.json', dir)))
const browser = await chromium.launch({ channel: 'chrome' })
const result = { chrome: browser.version(), errors: [], joints: {}, bounds: {}, playback: [] }
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } })
page.on('pageerror', e => { console.error(e.message); result.errors.push(e.message) })
page.on('console', msg => { if (msg.type() === 'error') result.errors.push(msg.text()) })
page.on('request', r => { if (/^https?:/.test(r.url())) result.errors.push(r.url()) })
const select = (id, val) => page.selectOption('#' + id, String(val))
const seek = t => page.evaluate(t => window.lab.seek(t), t)
const shot = name => page.screenshot({ path: fileURLToPath(new URL(name + '.png', out)) })
async function phase(name) {
  if (await page.inputValue('#phase') !== name) await select('phase', name)
  await page.waitForFunction(() => document.body.dataset.ready || document.querySelector('#notice button'))
  assert.equal(await page.getAttribute('body', 'data-ready'), name, await page.textContent('#notice'))
}
async function check() {
  const actual = await page.evaluate(() => window.lab.views.map(({ actor }) => {
    const { meta, model, mixer, id } = actor
    return [id, meta.first + mixer.time * meta.fps,
      ['Root', 'Pelvis', 'Head', 'Foot_L', 'Foot_R', 'Hand_L', 'Hand_R'].map(name => {
        const bone = model.getObjectByName(name)
        const p = bone.getWorldPosition(bone.position.clone()).multiplyScalar(1000)
        return [name, p.toArray()]
      })]
  }))
  for (const [id, f, nodes] of actual) {
    if (!(id in source) || Math.abs(f - Math.round(f)) > .0001) continue
    const target = source[id].samples[Math.round(f)]
    const error = Math.max(...nodes.map(([n, v]) => Math.hypot(...v.map((x, i) => x - target[n][i]))))
    result.joints[id] = Math.max(error, result.joints[id] ?? 0)
    assert.ok(error < .01, [id, f, error].join(' '))
  }
}
async function cheekBounds(clip, local) {
  const actual = await page.evaluate(() => window.lab.views.map(({ actor, frames }) => {
    const parts = {}
    for (const { o } of actor.meshes) {
      if (!o.isSkinnedMesh) continue
      o.computeBoundingBox()
      const { min, max } = o.boundingBox.clone().applyMatrix4(o.matrixWorld)
      parts[o.name] = [min.x, -max.z, min.y, max.x, -min.z, max.y].map(x => x * 1000)
    }
    return [actor.id, parts, frames, actor.mixer.time * actor.meta.fps]
  }))
  assert.equal(actual.length, 2)
  for (const [id, parts, frames, current] of actual) {
    assert.deepEqual(frames, reports[id].clips[clip])
    const frame = frames[0] + local
    assert.ok(Math.abs(current - frame) < .001, [clip, local, current].join(' '))
    assert.equal(Object.keys(parts).length, 8)
    const expected = reports[id].frames[frame]
    const errors = Object.entries(parts).flatMap(([name, p]) => expected[name].flat().map((x, i) => Math.abs(p[i] - x)))
    const error = Math.max(...errors)
    result.bounds[id] = Math.max(error, result.bounds[id] ?? 0)
    assert.ok(error < .006, [id, frame, error].join(' '))
  }
}
async function checkCheek(clip) {
  const [style, side] = clip.split('_')
  const sign = side === 'L' ? 1 : -1
  const capture = tag => shot(clip + '-' + tag)
  await page.click('[data-style="' + style + '"]')
  await page.click('[data-side="' + side + '"]')
  console.log(clip)
  await cheekBounds(clip, clip === 'Palm_L' ? 0 : 90)
  // Sample the exported wrist in world space, including half frames.
  // A continuous but needlessly long spin also fails the travel budget.
  const arcs = await page.evaluate(side => window.lab.views.map(({ actor, frames }) => {
    const { model, mixer, meta } = actor
    const saved = mixer.time
    const paused = actor.action.paused
    actor.action.paused = false
    const hand = model.getObjectByName('Hand_' + side)
    const previous = hand.quaternion.clone()
    const current = previous.clone()
    let peak = 0
    const travel = [0, 0]
    for (let f = 0; f <= 180; f += .5) {
      mixer.setTime((frames[0] + f - meta.first) / meta.fps)
      hand.getWorldQuaternion(current).normalize()
      if (f) {
        const step = previous.angleTo(current) * 180 / Math.PI
        peak = Math.max(peak, step)
        travel[Number(f > 90)] += step
      }
      previous.copy(current)
    }
    actor.action.paused = false
    mixer.setTime(saved)
    actor.action.paused = paused
    model.updateMatrixWorld(true)
    return { id: actor.id, peak, travel }
  }), side)
  result.wrists ??= {}
  result.wrists[clip] = arcs
  for (const { id, peak, travel } of arcs)
    assert.ok(peak < 4 && Math.max(...travel) < 200, [clip, id, peak, ...travel].join(' '))
  await select('focus', 'full')
  await select('angle', 45 * sign)
  for (const f of [0, 23, 69, 90, 115, 170, 180]) {
    if (f === 0 || f === 180) await seek(f / 180)
    else await page.click('#beats button[value="' + f + '"]')
    assert.equal(+await page.inputValue('#time'), f)
    await cheekBounds(clip, f)
    if ([0, 180].includes(f)) await capture('full-' + f)
  }
  await seek(.5)
  for (const focus of ['full', 'face', 'elbow', 'palm']) {
    await select('focus', focus)
    for (const a of [0, 45 * sign, 90, -90, 180]) {
      await select('angle', a)
      await capture(focus + '-90-a' + a)
    }
  }
  await page.uncheck('#prop')
  for (const mode of ['other', 'nape', 'cuff', 'bottom']) {
    await select('focus', mode)
    await capture(mode + '-90')
  }
  await select('focus', 'nape')
  await page.uncheck('#veil')
  await capture('nape-90-no-veil')
  await select('focus', 'face')
  await capture('face-90-no-veil')
  await select('angle', 90 * sign)
  await capture('face-90-side-no-veil')
  await select('angle', 180)
  const sleeve = '[data-layer="Sleeve_' + side + '"]'
  await page.uncheck(sleeve)
  await select('focus', 'elbow')
  await capture('elbow-90-no-sleeve')
  assert.ok(await page.evaluate(side => window.lab.views.every(({actor}) => {
    const visible = n => actor.model.getObjectByName(n).visible
    return !visible('Veil') && !visible('Sleeve_' + side) &&
      visible('Sleeve_' + (side === 'L' ? 'R' : 'L')) && visible('Skirt')
  }), side))
  await page.check(sleeve)
  await page.check('#veil')
  await page.uncheck('#cloth')
  await select('focus', 'full')
  await capture('bare-90')
  await page.check('#cloth')
  await page.check('#prop')
  for (const focus of ['full', 'face', 'elbow']) {
    await select('focus', focus)
    await select('angle', 45 * sign)
    for (const f of [35, 45, 55, 60, 75, 82, 105, 115, 135]) {
      await seek(f / 180)
      await cheekBounds(clip, f)
      await capture(focus + '-' + f + '-a' + (45 * sign))
    }
  }
  await select('focus', 'face')
  for (const speed of ['1', '.25']) for (const reverse of [false, true]) {
    await select('speed', speed)
    await page.setChecked('#reverse', reverse)
    await seek((reverse ? 108 : 79) / 180)
    await page.click('#play')
    await page.waitForFunction(reverse => {
      const f = Number(document.querySelector('#time').value)
      return reverse ? f <= 103 : f >= 84
    }, reverse, { timeout: 10000 })
    const t = +await page.inputValue('#time')
    assert.ok(t > 0 && t < 180)
    await capture('play-' + speed + '-' + reverse)
    result.playback.push({ p: clip, speed, reverse, t })
    // Stop at both local ends rather than entering the adjacent excerpt.
    await seek((reverse ? 1 : 179) / 180)
    await page.click('#play')
    await page.waitForFunction(() => document.querySelector('#play').textContent === 'Phát', null, { timeout: 4000 })
    await cheekBounds(clip, reverse ? 0 : 180)
  }
  await seek(.5)
}
try {
  await page.goto(new URL('index.html?qa', dir).href)
  if (cheek) {
    assert.equal(await page.inputValue('#phase'), 'cheek')
    await phase('cheek')
    await cheekBounds('Palm_L', 0)
    for (const clip of Object.keys(inventory['20-cheek'].clips)) await checkCheek(clip)
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('cheek-mobile')
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.setViewportSize({ width: 1200, height: 760 })
    await select('angle', 45)
  }
  const phases = onlyCheek ? [] : ['stand', 'walk', 'turn', 'reach', 'grip', 'hold', 'lift', 'swing']
  if (cheek && !onlyCheek) phases.push('seat')
  for (const p of phases) {
    await phase(p)
    console.log(p)
    await select('focus', ['grip','hold'].includes(p) ? 'hands' : 'full')
    await page.setChecked('#prop', !['stand', 'walk', 'turn'].includes(p))
    for (const t of [0, .5, 1]) {
      await seek(t)
      await check()
      await shot(p + '-' + t)
    }
    if (p === 'seat') {
      for (const angle of [0, 45, 90, -90, 180]) {
        await select('angle', angle)
        for (const mode of ['full', 'face']) {
          await select('focus', mode)
          await shot('seat-' + mode + '-a' + angle)
        }
      }
      await select('angle', 45)
    }
    if (['walk', 'hold'].includes(p)) {
      for (const a of [0, 45, 90, -90, 180]) {
        await select('angle', a)
        await seek(.5)
        await shot(p + '-a' + a)
      }
      await select('angle', 45)
      await page.uncheck('#cloth')
      await page.uncheck('#normal')
      await shot(p + '-bare')
      await page.check('#cloth')
      await page.check('#normal')
      for (const mode of ['bottom', 'cuff']) {
        await select('focus', mode)
        await shot(p + '-' + mode)
      }
      await select('focus', 'full')
    }
  }
  for (const p of onlyCheek ? [] : ['walk', 'lift']) {
    await phase(p)
    for (const speed of ['1', '.25']) for (const reverse of [false, true]) {
      await select('speed', speed)
      await page.setChecked('#reverse', reverse)
      await seek(reverse ? 1 : 0)
      await page.click('#play')
      const sequence = []
      for (const step of [.2, .5, .8, 1]) {
        await page.waitForFunction(([step, reverse]) => {
          const t = Number(document.querySelector('#time').value)
          return (reverse ? 1000 - t : t) >= step * 1000
        }, [step, reverse], { timeout: 45000 })
        sequence.push(await page.inputValue('#time'))
        await shot('play-' + [p, speed, reverse, step].join('-'))
      }
      await page.waitForFunction(() => document.querySelector('#play').textContent === 'Phát')
      result.playback.push({ p, speed, reverse, sequence })
    }
  }
  if (!onlyCheek) {
    await phase('walk')
    await select('sync', 'real')
    await seek(.5)
    const times = await page.evaluate(() => window.lab.views.map(v => v.actor.mixer.time - (v.frames[0] - v.actor.meta.first) / v.actor.meta.fps))
    assert.ok(Math.max(...times) - Math.min(...times) < 1e-5)
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('mobile')
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  }
  await page.addInitScript(() => {
    const original = Uint8Array.fromBase64
    Uint8Array.fromBase64 = (...args) => {
      Uint8Array.fromBase64 = original
      return new Uint8Array(3)
    }
  })
  await page.goto(new URL('index.html?qa&phase=' + (cheek ? 'cheek' : 'walk'), dir).href)
  await page.waitForSelector('#notice button')
  assert.match(await page.textContent('#notice'), /Sai mã băm/)
  await page.click('#notice button')
  await phase(cheek ? 'cheek' : 'walk')
  if (cheek) await cheekBounds('Palm_L', 0)
  assert.deepEqual(result.errors, [])
  console.log(JSON.stringify(result))
  await writeFile(new URL('browser.json', out), JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}
