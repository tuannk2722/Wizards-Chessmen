import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const take = process.argv[2]
assert.match(take, /^[\w-]+$/)
const dir = new URL('../../artifacts/6d/' + take + '/', import.meta.url)
const out = new URL('chrome-' + Date.now() + '/', dir)
await mkdir(out)
console.log(fileURLToPath(out))
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1080, height: 740 } })
const result = { version: browser.version(), errors: [], performance: [] }
page.on('pageerror', e => result.errors.push(e.message))
page.on('console', m => { if (m.type() === 'error' || /PropertyBinding/.test(m.text())) result.errors.push(m.text()) })
const select = (id, value) => page.selectOption('#' + id, String(value))
const click = id => page.click('#' + id)
const open = async () => {
  await page.goto(new URL('index.html', dir).href)
  await page.waitForFunction(() => window.joinQA)
}

function measure() {
  const { actor: a, sequence } = window.joinQA
  const { root, model, meta, throne } = a
  const pos = o => o.getWorldPosition(root.position.clone())
  const q = o => o.getWorldQuaternion(root.quaternion.clone())
  const node = n => model.getObjectByName(n)
  const distance = (v, w) => 1000 * v.distanceTo(w)
  const body = node('Body'), attr = body.geometry.attributes.position
  const sole = [[], []]
  for (let i = 0; i < attr.count; i++) if (attr.getY(i) < .001) sole[Number(attr.getX(i) > 0)].push(i)
  if (sole.some(s => !s.length)) throw Error('Đế')
  const points = side => sole[side].map(i => body.getVertexPosition(i, root.position.clone()).applyMatrix4(body.matrixWorld))
  const stats = { routes: 0, center: 0, yaw: 0, slip: 0, seam: 0, grip: [0, 0], release: [], errors: a.errors }
  const joints = []
  model.traverse(o => { if (o.isBone || o.name.startsWith('Grip_')) joints.push(o) })
  function join(sample1, sample2) {
    sample1()
    const before = joints.map(pos)
    sample2()
    joints.forEach((o, i) => { stats.seam = Math.max(stats.seam, distance(pos(o), before[i])) })
  }
  for (let i = 0; i < 8; i++) for (let cells = 1; cells <= 7; cells++) {
    const angle = i * Math.PI / 4
    const plan = sequence(meta, [['Walk', cells, i % 2]], angle)
    a.start(plan)
    a.seek(plan.end)
    const goal = root.position.clone().set(Math.round(Math.sin(angle)), 0, Math.round(Math.cos(angle))).multiplyScalar(.06 * cells)
    stats.center = Math.max(stats.center, distance(pos(root), goal))
    stats.yaw = Math.max(stats.yaw, q(root).angleTo(root.quaternion.clone().setFromAxisAngle(goal.clone().set(0, 1, 0), angle)))
    stats.routes++
    if (i > 1) continue
    for (const e of plan.events.filter(e => e.name.startsWith('Support'))) {
      const side = Number(e.name.endsWith('L'))
      let anchor
      for (let t = -12; t <= 12; t++) {
        a.seek(e.frame + t / 4)
        const pts = points(side)
        anchor ??= pts
        pts.forEach((v, k) => { stats.slip = Math.max(stats.slip, distance(v, anchor[k])) })
      }
    }
    if (cells === 2) join(() => a.seek(74 - 1e-6), () => a.seek(74))
  }
  const cases = [[['Walk', 2]]]
  if (!throne) for (const side of ['Left','Right']) cases.push(['Stand','Walk','Turn' + side,'Walk','Stand'])
  if (throne) {
    for (const side of ['Left', 'Right']) {
      cases.push(['Reach', 'Grip', 'Hold', 'Lift' + side, 'Release' + side])
      cases.push(['StandUp', 'Walk', 'Turn' + side, 'Walk'])
    }
    cases.push(['SeatedCheek', 'Sit', 'StandUp', 'Stand', 'Look', 'SitDown'])
    for (const invalid of [['Walk', 'SitDown'], ['Grip', 'Walk'], ['LiftLeft', 'ReleaseRight']]) {
      let failed = false
      try { sequence(meta, invalid) } catch { failed = true }
      if (!failed) throw Error('Sai điều kiện nối')
    }
  }
  for (const names of cases) {
    const plan = sequence(meta, names)
    a.start(plan)
    for (const s of plan.segments.slice(1)) {
      join(() => a.sample(s.start, plan.segments[s.index - 1]), () => a.sample(s.start, s))
    }
    if (names[0] === 'Reach') {
      const wrists = () => ['L', 'R'].map(side => node('Grip_' + side).worldToLocal(pos(node('Hand_' + side))))
      const first = plan.segments[2].start, last = plan.segments.at(-1).start
      a.seek(first)
      const locked = wrists()
      for (let f = first; f <= last; f += .25) {
        a.seek(f)
        wrists().forEach((v, j) => { stats.grip[j] = Math.max(stats.grip[j], distance(v, locked[j])) })
      }
      a.seek(plan.end)
      stats.release.push(wrists().map((v, j) => distance(v, locked[j])))
    }
    for (const speed of [.5, 1, 2, 1000]) {
      a.start(plan)
      while (a.frame < plan.end) a.advance(7.3 * speed)
      if (a.log.length !== plan.events.length || a.log.some((e, i) => e.name !== plan.events[i].name ||
        e.frame !== plan.events[i].frame || e.index !== plan.events[i].index)) throw Error('Marker')
      a.seek(0)
      a.advance(plan.end)
      if (a.log.length !== plan.events.length) throw Error('Tua')
      if (names[0] === 'Reach' && (!a.log.find(e => e.name === 'Land').attached ||
          a.log.find(e => e.name === 'Open').attached)) throw Error('Gắn nhả')
    }
    a.seek(plan.end)
    stats.center = Math.max(stats.center, distance(pos(root), plan.at))
    stats.yaw = Math.max(stats.yaw, q(root).angleTo(root.quaternion.clone().setFromAxisAngle(root.position.clone().set(0, 1, 0), plan.yaw)))
  }
  return stats
}

async function review() {
  const views = ['0', '90', '-90', '180', '35', 'board']
  const lift = { frames: [57, 58, 89, 208, 230, 244], zooms: ['body', 'hands'] }
  const cases = {
    walk: { frames: [73, 74, 75, 102, 148, 46], zooms: ['body', 'feet'] },
    left: lift,
    right: lift,
    seat: { frames: [180, 210, 302, 332, 404, 508], zooms: ['body'] },
    rise: { frames: [92, 211, 212, 257, 301, 421], zooms: ['body'] }
  }
  const shots = []
  for (const piece of ['queen', 'king']) {
    await select('piece', piece)
    await select('heading', 1)
    await select('cells', 1)
    const tasks = piece === 'queen' ? Object.keys(cases) : ['walk']
    for (const task of tasks) {
      await select('task', task)
      const { frames, zooms } = cases[task]
      assert.equal(frames.length, views.length, task)
      for (const zoom of zooms) {
        await select('zoom', zoom)
        for (const [i, view] of views.entries()) {
          await select('view', view)
          const bytes = await page.evaluate(frame => {
            joinQA.actor.seek(frame)
            joinQA.draw()
            return document.querySelector('canvas').toDataURL('image/jpeg', .94).split(',')[1]
          }, frames[i])
          await writeFile(new URL(shots.length + '.jpg', out), Buffer.from(bytes, 'base64'))
          shots.push({ piece, task, frame: frames[i], view, zoom })
        }
      }
    }
    await select('task', 'walk')
    await select('heading', 0)
    await select('zoom', 'body')
  }
  await writeFile(new URL('shots.json', out), JSON.stringify(shots, null, 2))
  const layout = views.length + 'x' + shots.length / views.length
  execFileSync('ffmpeg', ['-loglevel', 'error', '-i', '%d.jpg', '-vf', 'scale=210:-2,tile=' + layout, '-frames:v', '1', 'review.jpg'], { cwd: out })
}

try {
  await open()
  for (const id of ['queen', 'king']) {
    await select('piece', id)
    for (const faction of ['Crimson', 'Ivory']) {
      await select('faction', faction)
      assert.equal(await page.evaluate(() => {
        const { model } = joinQA.actor
        const { material } = model.getObjectByName('Body')
        if (!material.map || !material.roughnessMap || !material.normalMap ||
            material.normalScale.x !== 1 || (model.getObjectByName('QueenRoot') && !model.getObjectByName('ThroneMesh'))) return null
        return material.name
      }), faction)
    }
    result[id] = await page.evaluate(measure)
    console.log(id, result[id])
    await click('reset')
    await page.locator('#time').evaluate(el => { el.value = 53; el.dispatchEvent(new Event('input')) })
    await click('extend')
    assert.equal(await page.inputValue('#cells'), '3')
    await click('left')
    await click('skip')
    await click('play')
    await page.waitForTimeout(280)
    await click('play')
    const paused = await page.inputValue('#time')
    await page.waitForTimeout(120)
    assert.equal(await page.inputValue('#time'), paused)
    assert.ok(Number(paused) > 0)
    await click('missing')
    assert.ok(await page.isDisabled('#play'))
    await click('missing')
    assert.ok(await page.isEnabled('#play'))
    await select('cells', 2)
  }
  if (!process.argv.includes('--quick')) {
    await review()
    for (const id of ['queen', 'king']) {
      await select('piece', id)
      await select('task', 'walk')
      await select('cells', 2)
      for (const zoom of ['body', 'wide']) {
        await select('zoom', zoom)
        for (const moving of [false, true]) {
          await click('reset')
          result.performance.push(await page.evaluate(async ({ id, zoom, moving }) => {
            const { renderer, actor, draw } = joinQA
            const times = []
            let prev
            for (let i = 0; i < 181; i++) {
              const now = await new Promise(requestAnimationFrame)
              if (i > 30) times.push(now - prev)
              prev = now
              if (moving) actor.advance(.5)
              draw()
            }
            return { id, zoom, moving, fps: 150000 / times.reduce((a,b) => a+b),
              p95: times.sort((a,b) => a-b)[142], ...renderer.info.render, ...renderer.info.memory,
              heap: performance.memory?.usedJSHeapSize, size: [renderer.domElement.width, renderer.domElement.height] }
          }, { id, zoom, moving }))
        }
      }
    }
  }
  await page.route('**/library.js', async route => {
    const source = await readFile(new URL('library.js', dir), 'utf8')
    await route.fulfill({ contentType: 'application/javascript', body: source + ';delete library.queen.data.LiftLeft' })
  })
  await open()
  await select('task', 'left')
  assert.ok(await page.isDisabled('#play'))
  await select('task', 'right')
  assert.ok(await page.isEnabled('#play'))
  assert.deepEqual(result.errors, [])
  for (const s of [result.queen, result.king]) {
    assert.deepEqual(s.errors, {})
    assert.ok(s.center <= .6 && s.yaw < .0001 && s.seam < .001 && s.slip <= 1.2)
    assert.ok(s.grip.every(x => x <= 1.8) && s.release.flat().every(x => x > 5))
  }
} finally {
  await writeFile(new URL('result.json', out), JSON.stringify(result, null, 2))
  await browser.close()
}
