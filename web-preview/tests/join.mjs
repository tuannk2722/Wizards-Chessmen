import assert from 'node:assert/strict'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { hash } from '../scripts/contract.mjs'

const root = new URL('../../', import.meta.url)
const dir = new URL('artifacts/stage5/join/', root)
const out = new URL('web-' + Date.now() + '/', dir)
await mkdir(out)
console.log(fileURLToPath(out))
const json = async url => JSON.parse(await readFile(url))
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 900, height: 750 } })
const result = { version: browser.version(), errors: [], offsets: {}, playback: [] }
const shot = name => page.screenshot({ path: fileURLToPath(new URL(name + '.png', out)) })
const select = (id, value) => page.selectOption('#' + id, String(value))
const seek = frame => page.evaluate(f => window.joinQA.seek(f), frame)
page.on('pageerror', e => result.errors.push(e.message))
page.on('request', r => { if (/^https?:/.test(r.url())) result.errors.push(r.url()) })
const url = new URL('index.html?qa', dir)
try {
  await page.goto(url.href)
  await page.waitForSelector('body[data-ready]')
  await shot('start')
  for (const name of ['queen', 'king']) {
    const data = await json(new URL(name + '.json', dir))
    const dirName = 'assets/characters/' + name + '/'
    const locks = (await json(new URL(dirName + (name === 'queen' ? 'runtime-3b5.json' : 'runtime-4d.json'), root))).sha256
    if (name === 'queen') Object.assign(locks, await json(new URL(dirName + 'studies.json', root)))
    const files = name === 'queen' ? ['queen-runtime/20-seat.glb', 'queen-gait/20-gait.glb'] : ['king-4d/20/motion.glb']
    for (const file of files) {
      const bytes = await readFile(new URL('validation/latest/' + file, root))
      assert.equal(hash(bytes), locks[file.split('/').at(-1)])
      await page.evaluate(async ([id, buf]) => window.joinQA.load(id, buf, false),
        [file.split('/')[0], bytes.toString('base64')])
    }
    await select('piece', name)
    const metrics = await page.evaluate(({ name, data }) => {
      const { actors, seek } = window.joinQA
      const { root } = actors[name]
      const bone = n => root.getObjectByName(n)
      const point = n => bone(n).getWorldPosition(bone(n).position.clone()).multiplyScalar(1000)
      seek(0)
      const chair = point(data.throne)
      const errors = { chair: 0, root: 0, bounds: 0, foot: 0 }
      for (let f = 0; f <= 316; f++) {
        seek(f)
        errors.chair = Math.max(errors.chair, chair.distanceTo(point(data.throne)))
        const v = point('Root')
        errors.root = Math.max(errors.root, ...[v.x, -v.z, v.y].map((c,i) => Math.abs(c - data.roots[f][i])))
        if (f % 16 && ![91,92,93,211,212,213,300,301,302,316].includes(f)) continue
        for (const n of data.parts) {
          const o = bone(n)
          o.computeBoundingBox()
          const { min, max } = o.boundingBox.clone().applyMatrix4(o.matrixWorld)
          const xyz = [min.x, -max.z, min.y, max.x, -min.z, max.y]
          errors.bounds = Math.max(errors.bounds, ...data.frames[f][n].flat().map((a,i) => Math.abs(a - 1000 * xyz[i])))
        }
      }
      errors.turn = Math.abs(2 * Math.atan2(bone('Root').quaternion.y, bone('Root').quaternion.w) - Math.PI / 2)
      for (const f of [92, 212, 301]) {
        seek(f)
        const base = [point('Foot_L'), point('Foot_R')]
        for (let i = -8; i <= 8; i++) {
          seek(f + i / 4)
          errors.foot = Math.max(errors.foot, base[0].distanceTo(point('Foot_L')), base[1].distanceTo(point('Foot_R')))
        }
      }
      return errors
    }, { name, data })
    console.log(name, metrics)
    assert.ok(Math.max(...Object.values(metrics)) < .01 && metrics.turn < .0001)
    result.offsets[name] = metrics
    await page.setViewportSize({ width: 720, height: 650 })
    for (const f of [0,37,69,90,92,94,138,210,212,214,250,299,301,303,316]) {
      const views = [92,212,301].includes(f) ? [0,45,90,-90,180] : [f > 250 ? 0 : 90]
      for (const angle of [...views, 'foot']) {
        const foot = angle === 'foot'
        await select('zoom', foot ? 'foot' : 'body')
        await page.setChecked('#clothes', !foot)
        await select('view', foot ? f > 250 ? 0 : 90 : angle)
        await seek(f)
        await shot(name + '-after-' + f + '-' + angle)
        const poseError = await page.evaluate(({f, name, foot}) => {
          const { actors, camera, renderer, scene } = window.joinQA
          const king = name === 'king'
          const ref = actors[king ? 'king-4d' : f <= 92 ? 'queen-runtime' : 'queen-gait']
          const source = f <= 92 ? (king ? 437 : 0) + f :
            f <= 212 ? (king ? 634 : 0) + f - 92 : (king ? 755 : 121) + Math.min(301, f) - 212
          const current = actors[name].root
          current.visible = false
          ref.root.visible = true
          ref.action.paused = false
          ref.mixer.setTime(source / 30)
          ref.root.traverse(o => {
            if (!o.isMesh) return
            o.visible = o.isSkinnedMesh ? (!foot || ['Body','Crown','HairBeard'].includes(o.name))
              : f <= 92 && o.name.endsWith('ThroneMesh')
          })
          ref.root.position.z = f <= 92 ? 0 : (king ? .04245 : .023) + (f > 212 ? .06 : 0)
          renderer.render(scene, camera)
          let error = 0
          current.traverse(o => {
            if (!o.isBone || o.name === 'Root') return
            const original = ref.root.getObjectByName(o.name)
            const point = n => n.getWorldPosition(n.position.clone())
            error = Math.max(error, 1000 * point(o).distanceTo(point(original)))
          })
          return error
        }, {name, f, foot})
        assert.ok(poseError < .01, name + ' pose ' + f + ' ' + poseError)
        metrics.pose = Math.max(metrics.pose ?? 0, poseError)
        await shot(name + '-before-' + f + '-' + angle)
      }
    }
    await page.check('#clothes')
    await select('zoom', 'stage')
    await select('view', '45')
    for (const speed of ['1', '0.25']) {
      await select('speed', speed)
      for (const reverse of [false,true]) {
        await page.setChecked('#reverse', reverse)
        for (const seam of [92,212,301]) {
          await seek(seam + (reverse ? 3 : -3))
          await page.click('#play')
          await page.waitForFunction(({seam, reverse}) => (Number(document.querySelector('#time').value)-seam) * (reverse ? -1 : 1) >= 2, {seam, reverse}, {timeout:5000})
          result.playback.push([name,speed,reverse,seam,await page.inputValue('#time')])
          await shot([name,'play',speed,reverse,seam].join('-'))
        }
      }
    }
    await seek(0)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.click('[data-start="212"]')
    assert.equal(await page.inputValue('#time'), '212')
    await shot(name + '-mobile')
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  }
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('once')) {
      sessionStorage.setItem('once', 'yes')
      Uint8Array.fromBase64 = () => { throw Error('QA') }
    }
  })
  await page.reload()
  await page.click('#error button')
  await page.waitForSelector('body[data-ready]')
  assert.deepEqual(result.errors, [])
  await writeFile(new URL('result.json', out), JSON.stringify(result, null, 2))
  console.log('Verified',result.playback.length)
} finally {
  await browser.close()
}
