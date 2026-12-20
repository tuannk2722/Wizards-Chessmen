import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import validator from 'gltf-validator'
import { build } from 'vite'
import { hash } from '../scripts/contract.mjs'

const posture = process.argv.includes('--posture')
const dir = '../validation/latest/' + (posture ? 'queen-posture/' : 'queen-motion/')
const report = JSON.parse(await readFile(dir + 'export.json'))
const bytes = await readFile(dir + 'motion.glb')
assert.equal(hash(await readFile('../assets/masters/retopo04/rest.blend')), report.source)
assert.equal(hash(await readFile('../blender/characters/queen/standing.py')), report.sculpt)
assert.equal(hash(await readFile(dir + 'motion.blend')), report.blend)
if (posture) {
  assert.equal(report.geometry, '1565ad793f97616da4883efccf4e59390253055c7599c081e55ef685e488f779')
  assert.equal(report.frames.length, 197)
  assert.equal(report.sections.length, 8)
  assert.equal(report.supports.length, report.frames.length)
  assert.equal(report.morphs.length, report.frames.length)
  assert.deepEqual(report.supports[0].sort(), ['Hand_R/Lap', 'Skirt/ThroneMesh', 'Sleeve_L/ThroneMesh'])
  assert.deepEqual(report.supports.at(-1).sort(), report.supports[0])
  // Release the lap before the rail, and take the weight in reverse order.
  for (const [frame, expected] of [
    [15, ['Skirt/ThroneMesh', 'Sleeve_L/ThroneMesh']],
    [26, ['Skirt/ThroneMesh']], [92, []], [165, ['Skirt/ThroneMesh']],
    [179, ['Skirt/ThroneMesh', 'Sleeve_L/ThroneMesh']]
  ]) assert.deepEqual([...report.supports[frame]].sort(), expected)
  assert.ok(Object.values(report.morphs[92]).flat().every(x => x === 0))
  assert.deepEqual(report.morphs[0], report.morphs.at(-1))
  assert.deepEqual(Object.keys(report.morphs[0]).sort(), ['Body','Drape','Fold','Skirt','Sleeve_L','Sleeve_R'])
  assert.equal(hash(await readFile('../assets/props/throne/model.blend')), report.throne)
} else assert.equal(hash(await readFile(dir + 'standing.blend')), report.standing)
assert.equal(hash(bytes), report.glb)
assert.deepEqual(report.failures, [])
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
assert.equal(gltf.animations.length, 1)
if (posture) {
  const throne = gltf.nodes.find(n => n.name === 'ThroneRoot')
  assert.deepEqual(throne.children.map(i => gltf.nodes[i].name).sort(), ['Grip_L', 'Grip_R', 'ThroneMesh'])
  const channels = gltf.animations[0].channels
  assert.equal(channels.filter(c => c.target.path === 'weights').length, 6)
  assert.ok(channels.every(c => !/^(Throne|Grip_)/.test(gltf.nodes[c.target.node].name)))
}
assert.equal(gltf.nodes.filter(n => n.name === 'QueenRoot').length, 1)
assert.equal(gltf.nodes.filter(n => n.skin != null).length, 8)
assert.ok(gltf.nodes.every(n => !/^(MCH|CTRL)_/.test(n.name)))
const { issues } = await validator.validateBytes(new Uint8Array(bytes), { uri: 'motion.glb' })
assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages.slice(0, 4)))
assert.equal(issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 4)))
const bundle = await build({
  configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/motion.js', formats: ['iife'], name: 'Motion' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
let standing
if (!posture) {
  const asset = await readFile(dir + 'standing.glb')
  assert.equal(hash(asset), report.standingGlb)
  const checked = await validator.validateBytes(new Uint8Array(asset), { uri: 'standing.glb' })
  assert.equal(checked.issues.numErrors, 0, JSON.stringify(checked.issues.messages.slice(0, 4)))
  assert.equal(checked.issues.numWarnings, 0)
  const sculpt = JSON.parse(asset.subarray(20, 20 + asset.readUInt32LE(12)).toString())
  assert.equal(sculpt.animations.length, 1)
  assert.deepEqual(sculpt.nodes.filter(n => n.skin != null).map(n => n.name).sort(),
    ['Body', 'Crown', 'Drape', 'Fold', 'Skirt', 'Sleeve_L', 'Sleeve_R', 'Veil'])
  assert.ok(sculpt.nodes.every(n => !/^(CTRL_|MCH_)/.test(n.name)))
  for (const sampler of sculpt.animations[0].samplers) {
    assert.equal(sculpt.accessors[sampler.input].max[0], (report.armFrames - 1) / report.armFps)
  }
  const figure = sculpt.nodes.find(node => node.name === 'Body')
  const primitive = sculpt.meshes[figure.mesh].primitives[0]
  const bounds = sculpt.accessors[primitive.attributes.POSITION]
  assert.ok(Math.abs(bounds.min[1]) < 0.00003 && bounds.max[1] > .087, 'Missing head or feet')
  assert.ok(bounds.min[0] < -.022 && bounds.max[0] > .022, 'Missing hands')
  assert.equal(report.sections.length, 7)
  assert.equal(report.frames.length, 908)
  const accessorBytes = (doc, buffer, accessor) => {
    const view = doc.bufferViews[accessor.bufferView]
    assert.equal(accessor.byteOffset ?? 0, 0)
    assert.equal(view.byteStride, undefined)
    const start = 28 + buffer.readUInt32LE(12) + (view.byteOffset ?? 0)
    return buffer.subarray(start, start + view.byteLength)
  }
  const geometry = (doc, buffer, node, field) => {
    const primitive = doc.meshes[node.mesh].primitives[0]
    return accessorBytes(doc, buffer, doc.accessors[field === 'indices' ? primitive.indices : primitive.attributes[field]])
  }
  // Each finger joint must curl independently of the wrist in the full exercise.
  const clip = gltf.animations[0]
  const fingers = clip.channels.filter(({ target }) => target.path === 'rotation' &&
    /^(Thumb|Index|Middle|Ring|Little)_0[123]_[LR]$/.test(gltf.nodes[target.node].name))
  assert.equal(new Set(fingers.map(c => c.target.node)).size, 30)
  for (const { sampler, target } of fingers) {
    const output = gltf.accessors[clip.samplers[sampler].output]
    assert.equal(output.count, report.frames.length)
    assert.equal(output.type, 'VEC4')
    const rotations = accessorBytes(gltf, bytes, output)
    const at = (frame, i) => rotations.readFloatLE(16 * frame + 4 * i)
    const dot = [0, 1, 2, 3].reduce((sum, i) => sum + at(403, i) * at(431, i), 0)
    assert.ok(Math.abs(dot) < .999, 'Static finger joint ' + gltf.nodes[target.node].name)
  }
  for (const node of sculpt.nodes.filter(n => n.skin != null)) {
    const full = gltf.nodes.find(n => n.name === node.name)
    assert.ok(full?.skin != null)
    for (const field of ['indices', 'POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0']) {
      assert.equal(hash(geometry(sculpt, asset, node, field)), hash(geometry(gltf, bytes, full, field)),
        'Different ' + field + ' in ' + node.name)
    }
  }
  standing = asset.toString('base64')
}
const data = JSON.stringify({ report, model: bytes.toString('base64'), standing }).replaceAll('<', '\\u003c')
const template = await readFile('study/motion.html', 'utf8')
const html = template.replace('<!-- viewer -->', () =>
  '<script type="application/json" id="data">' + data + '</script><script>' + script + '</script>')
await writeFile(dir + 'index.html', html)
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 820 } })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) })
  const url = pathToFileURL(dir + 'index.html').href
  await page.goto(url + '#qa')
  await page.locator('[data-ready]').waitFor({ timeout: 90000 })
  const error = Number(await page.getAttribute('body', 'data-error'))
  assert.ok(error < .005, 'GLB mismatch ' + error)
  const capture = async name => {
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.screenshot({ path: dir + name + '.png' })
  }
  if (posture) {
    await capture('seated')
    for (const view of ['lap', 'rail', 'feet']) {
      await page.selectOption('#view', view)
      await page.locator('canvas').waitFor()
    }
    await page.click('#reset')
  }
  for (const section of report.sections) {
    await page.selectOption('#chapter', String(section.start))
    assert.equal(await page.textContent('#label'), section.name)
    assert.equal(await page.inputValue('#time'), String(section.start))
  }
  await page.selectOption('#chapter', 'all')
  for (const clothes of [true, false]) {
    await page.locator('#clothes').setChecked(clothes)
    for (const view of ['0', '45', '90', '-90', '180']) {
      await page.selectOption('#view', view)
      for (const speed of ['1', '.25']) {
        await page.selectOption('#speed', speed)
        const initial = await page.inputValue('#time')
        await page.click('#play')
        await page.waitForFunction(v => document.querySelector('#time').value !== v, initial)
        await page.click('#play')
      }
    }
    const shots = posture
      ? [[0, 45], [22, -90], [36, 90], [47, 0], [55, 45], [66, 180], [72, -90],
          [92, 90], [114, 45], [136, -90], [156, 0], [181, 90]]
      : [[18, 0], [106, 0], [180, 45], [266, 180], [403, 45],
          [483, 90], [524, 0], [643, -90], [711, 90], [730, 45], [845, -90]]
    for (const [frame, view] of shots) {
      await page.selectOption('#view', String(view))
      await page.locator('#time').evaluate((slider, v) => {
        slider.value = v
        slider.dispatchEvent(new Event('input'))
      }, frame)
      await capture((clothes ? 'cloth-' : 'body-') + frame)
    }
    // Review breakdown poses between extremes, rendered by the same mixer as playback.
    await page.selectOption('#view', clothes ? '45' : '90')
    const sheet = await page.evaluate(posture => {
      const source = document.querySelector('canvas')
      const slider = document.querySelector('#time')
      const sheet = document.createElement('canvas')
      sheet.width = 1200
      sheet.height = 960
      const ctx = sheet.getContext('2d')
      ctx.fillStyle = '#1b292d'
      ctx.fillRect(0, 0, sheet.width, sheet.height)
      const frames = posture
        ? [0, 16, 26, 35, 44, 50, 55, 62, 68, 72, 79, 92, 115, 126, 134, 145, 155, 167, 180, 196]
        : [0, 165, 219, 241, 256, 278, 322, 360, 389, 413,
            475, 506, 546, 574, 634, 690, 711, 720, 730, 748]
      frames.forEach((frame, i) => {
        slider.value = frame
        slider.dispatchEvent(new Event('input'))
        ctx.drawImage(source, (source.width - source.height) / 2, 0, source.height, source.height,
          i % 5 * 240, Math.floor(i / 5) * 240, 240, 240)
      })
      return sheet.toDataURL().split(',')[1]
    }, posture)
    await writeFile(dir + (clothes ? 'clothed.png' : 'unclothed.png'), Buffer.from(sheet, 'base64'))
  }
  await page.check('#clothes')
  await page.click('#reset')
  if (posture) {
    await page.selectOption('#speed', '1')
    await page.selectOption('#view', '-90')
    const strip = await page.evaluate(async () => {
      const play = document.querySelector('#play')
      const slider = document.querySelector('#time')
      slider.value = 0
      slider.dispatchEvent(new Event('input'))
      const canvas = document.querySelector('canvas')
      const out = document.createElement('canvas')
      out.width = 1200
      out.height = 480
      const ctx = out.getContext('2d')
      ctx.fillStyle = '#1b292d'
      ctx.fillRect(0, 0, out.width, out.height)
      play.click()
      const start = performance.now()
      let i = 0
      while (i < 10) {
        await new Promise(requestAnimationFrame)
        if (performance.now() - start > 12000) throw Error('Playback stalled')
        if (Number(slider.value) < 20 + 16 * i) continue
        ctx.drawImage(canvas, (canvas.width - canvas.height) / 2, 0, canvas.height, canvas.height,
          i % 5 * 240, Math.floor(i / 5) * 240, 240, 240)
        i++
      }
      play.click()
      return out.toDataURL().split(',')[1]
    })
    await writeFile(dir + 'playback.png', Buffer.from(strip, 'base64'))
    await page.click('#reset')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await capture('mobile')
  const broken = await browser.newPage()
  await broken.setContent(html.replace(bytes.toString('base64'), '!'))
  await broken.getByText('Không mở được bài thử.').waitFor()
  await broken.close()
  // Leave #qa first. A same-document hash change already triggers the viewer's reload.
  await page.goto('about:blank')
  await page.goto(posture ? url : url + '#standing')
  await page.locator('[data-ready]').waitFor({ timeout: 30000 })
  if (!posture) {
    await page.locator('body.standing').waitFor()
    await page.setViewportSize({ width: 1000, height: 950 })
    await capture('standing')
    for (const angle of ['45', '90', '180', '-90', '-45', 'top', 'bottom', 'below', 'cuff', 'hand', 'drape', '0']) {
      await page.selectOption('#view', angle)
      const distinct = await page.locator('canvas').evaluate(canvas => {
        document.querySelector('#view').dispatchEvent(new Event('change'))
        const sample = document.createElement('canvas')
        sample.width = sample.height = 48
        const ctx = sample.getContext('2d')
        ctx.drawImage(canvas, 0, 0, 48, 48)
        return new Set(ctx.getImageData(0, 0, 48, 48).data).size
      })
      assert.ok(distinct > 20, 'Blank standing view ' + angle)
    }
    const canvas = page.locator('canvas')
    const dressed = await canvas.screenshot()
    assert.equal(await page.locator('#time').getAttribute('max'), String(report.armFrames - 1))
    await page.selectOption('#chapter', '75')
    await page.locator('#time').evaluate(slider => {
      slider.value = 107
      slider.dispatchEvent(new Event('input'))
    })
    const bent = await canvas.screenshot()
    assert.notDeepEqual(bent, dressed)
    await page.uncheck('#clothes')
    assert.notDeepEqual(await canvas.screenshot(), bent)
    await page.getByText('Cơ thể · Đã ẩn trang phục').waitFor()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.selectOption('#view', 'bottom')
    await page.check('#clothes')
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.click('#reset')
    assert.equal(await page.inputValue('#view'), '0')
    await page.click('#switch')
    await page.locator('body[data-ready]:not(.standing) #play').waitFor()
  }
  assert.deepEqual(errors, [])
  await writeFile(dir + 'browser.json', JSON.stringify({ chrome: browser.version(), issues, errors, error }))
  console.log('Motion QA passed', browser.version(), issues.numWarnings, 'warnings')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
