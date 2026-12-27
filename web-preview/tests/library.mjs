import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { serveFiles } from '../scripts/runtime.mjs'

assert.equal(process.argv.length, 3)
assert.match(process.argv[2], /^[a-zA-Z0-9_-]+$/)
const dir = new URL('../../artifacts/6c/' + process.argv[2] + '/', import.meta.url)
const out = new URL('web-' + Date.now() + '/', dir)
await mkdir(out)
console.log(fileURLToPath(out))

// Compare every packed frame in Three.js space, including both ends via the viewer.
function measure({ name, rows, clip }) {
  const { draw, actors: [{ root, mixer, action }] } = window.trialQA
  const last = rows.length - 1
  if (Math.abs(action.getClip().duration * 30 - last) > .001) throw Error('duration')
  if (!action.getClip().name.endsWith('_' + name)) throw Error('wrong action')
  const loop = document.querySelector('#loop')
  if (loop.checked !== clip.loop || loop.disabled === clip.loop) throw Error('loop')
  const marks = document.querySelector('#marks select')
  for (const m of clip.markers) {
    marks.value = String(m.frame)
    marks.dispatchEvent(new Event('change'))
    if (Math.abs(action.time * 30 - m.frame) > .001) throw Error('marker ' + m.name)
  }
  function sample(f) {
    action.paused = false
    mixer.setTime(f / 30)
    root.updateMatrixWorld(true)
  }
  const node = n => root.getObjectByName(n)
  const point = n => node(n).getWorldPosition(root.position.clone())
  let peak = 0, slip = 0
  for (let f = 0; f <= last; f++) {
    if (f === 0 || f === last) draw(f)
    else sample(f)
    for (const [n, [x, y, z]] of Object.entries(rows[f])) {
      const p = point(n).multiplyScalar(1000)
      peak = Math.max(peak, Math.hypot(p.x - x, p.y - z, p.z + y))
    }
  }
  if (name === 'Walk') {
    const body = node('Body'), pos = body.geometry.attributes.position
    const soles = [[], []]
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < .001) soles[Number(pos.getX(i) > 0)].push(i)
    }
    if (soles.some(s => !s.length)) throw Error('Missing sole')
    for (let step = 0; step < 7; step++) {
      let anchor
      for (let tick = 16; tick <= 40; tick++) {
        sample(11 + 14 * step + tick / 4)
        const pts = soles[step % 2].map(i => body.getVertexPosition(i, body.position.clone()).applyMatrix4(body.matrixWorld))
        anchor ??= pts
        pts.forEach((v, i) => { slip = Math.max(slip, 1000 * v.distanceTo(anchor[i])) })
      }
    }
  } else if (name.startsWith('Lift') || name === 'Hold') {
    const anchor = {}
    for (let tick = 0; tick <= 4 * last; tick++) {
      sample(tick / 4)
      for (const s of ['L', 'R']) {
        const wrist = node('Grip_' + s).worldToLocal(point('Hand_' + s))
        anchor[s] ??= wrist
        slip = Math.max(slip, 1000 * wrist.distanceTo(anchor[s]))
      }
    }
  }
  return { frames: rows.length, peakMm: peak, slipMm: slip }
}

const browser = await chromium.launch({ channel: 'chrome' })
const result = { version: browser.version(), errors: [], playback: [] }
const page = await browser.newPage({ viewport: { width: 1000, height: 720 } })
page.setDefaultTimeout(90000)
page.on('pageerror', e => result.errors.push(e.message))
page.on('console', msg => { if (/THREE\.PropertyBinding/.test(msg.text())) result.errors.push(msg.text()) })
const select = (id, value) => page.selectOption('#' + id, String(value))
const ready = () => page.waitForFunction(() => window.trialQA?.actors.length === 1 && !document.querySelector('#status').textContent)

// Use the advancing playback clock, never a sequence of paused seeks.
async function playback(label, center, speed, movie) {
  await select('angle', 'play')
  await select('zoom', 'full')
  await select('speed', speed)
  const start = movie ? 0 : center - Math.sign(speed) * 3
  await page.evaluate(({ start, movie }) => {
    window.trialQA.draw(start)
    if (movie) {
      // Read the WebGL buffer immediately after the player's own animation tick.
      const canvas = document.querySelector('canvas'), time = document.querySelector('#time')
      const frames = {}
      function capture() {
        const frame = Math.round(Number(time.value))
        frames[frame] ??= canvas.toDataURL('image/jpeg', .92).split(',')[1]
      }
      capture()
      const raf = window.requestAnimationFrame
      window.requestAnimationFrame = fn => raf.call(window, now => { fn(now); capture() })
      window.finishMovie = () => {
        window.requestAnimationFrame = raf
        return frames
      }
    }
  }, { start, movie })
  await page.click('#play')
  await page.waitForFunction(({ movie, speed, start }) => {
    const t = document.querySelector('#time')
    return movie ? t.value === t.max : (Number(t.value) - start) * Math.sign(speed) > 5
  }, { movie, speed, start })
  const end = await page.evaluate(() => {
    const play = document.querySelector('#play')
    if (play.textContent === 'Dừng') play.click()
    const frame = Number(document.querySelector('#time').value)
    if (Math.abs(window.trialQA.actors[0].action.time * 30 - frame) > .051) throw Error('clock')
    return frame
  })
  const log = { label, speed, start, end }
  if (movie) {
    const frames = await page.evaluate(() => window.finishMovie())
    log.file = label + '.mp4'
    log.captured = Object.keys(frames).map(Number)
    assert.ok(frames[0] && frames[end] && log.captured.length > 10)
    // Retain the preceding image for missed frames. Do not synthesize motion.
    const sequence = []
    for (let f = 0; f <= end; f++) sequence.push(frames[f] ? Buffer.from(frames[f], 'base64') : sequence.at(-1))
    execFileSync('ffmpeg', ['-v', 'error', '-n', '-framerate', '30', '-f', 'image2pipe', '-i', '-',
      '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      fileURLToPath(new URL(log.file, out))], { windowsHide: true, input: Buffer.concat(sequence) })
  }
  result.playback.push(log)
}

const views = {
  SeatedCheek: [[48, 0], [65, -90], [78.5, -35], [90, 0, 'face'], [111.5, 45, 'face'], [120, 90], [135, 180]],
  StandUp: [[37, 90], [69, 180]], SitDown: [[50, -90], [90, 45]],
  Walk: [[0, 0], [22, 90], [46, 45], [46, 90, 'feet', 2], [74, -90], [94, 180], [120, 'play']],
  TurnLeft: [[45, 90]], TurnRight: [[45, -90]], Look: [[24, 0], [42, 45, 'face']],
  Reach: [[30, 90], [39, -35, 'hands']], Grip: [[10, 0, 'hands']], Hold: [[15, 45, 'hands']],
  LiftLeft: [[0, 0], [4, 90], [28, 45, 'hands'], [62, 0], [100, 180], [120, -90]],
  LiftRight: [[4, -90], [62, 45, 'hands'], [100, 'play'], [120, 90]],
  ReleaseLeft: [[18, 90, 'hands'], [32, 45]], ReleaseRight: [[18, -90, 'hands'], [58, 0]],
}
try {
  // Exercise an actual HTTP 404 once, then run all measurements offline.
  const server = await serveFiles(0, fileURLToPath(dir))
  try {
    await page.route('**/king_20.js', r => r.fulfill({ status: 404 }), { times: 1 })
    await page.goto('http://127.0.0.1:' + server.address().port + '/?qa')
    await ready()
    await select('lod', 'king_20')
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('king_20'))
    assert.ok(await page.isDisabled('#play'))
    result.missing = await page.textContent('#status')
    await select('lod', 'queen_20')
    await ready()
    await select('lod', 'king_20')
    await ready()
  } finally {
    server.close()
  }
  await page.goto(new URL('index.html?qa', dir).href)
  await ready()
  const ids = await page.locator('#lod option').evaluateAll(options => options.map(o => o.value))
  const runtime = !ids.includes('queen_Master')
  if (runtime) assert.deepEqual(ids, ['queen_M2','king_M2','queen_20','king_20'])
  else assert.deepEqual(ids.filter(id => !id.endsWith('_M2')), ['queen_20','queen_Master','king_20','king_Master'])
  for (const id of ids) {
    const reference = id === 'queen_M2' ? 'queen_20' : id
    const tracksDir = runtime ? new URL('../r2/', dir) : dir
    const { clips, tracks } = id === 'king_M2'
      ? { clips:await page.evaluate(() => window.library6c.king_M2),
          tracks:JSON.parse(await readFile(new URL('../../king-m2/tracks.json',dir))) }
      : JSON.parse(await readFile(new URL(reference.replace('_', '/') + '/result.json', tracksDir)))
    if (await page.inputValue('#lod') !== id) await select('lod', id)
    await ready()
    assert.deepEqual((await page.locator('#task option').evaluateAll(opts => opts.map(o => o.value))).sort(), Object.keys(clips).sort())
    assert.equal(await page.isVisible('#faction'), id.endsWith('_M2'))
    if (id.endsWith('_M2')) for (const name of ['Crimson','Ivory']) {
      await select('faction', name)
      assert.deepEqual(await page.evaluate(() => {
        const materials = []
        window.trialQA.actors[0].root.traverse(m => {
          if (m.isSkinnedMesh && m.material.normalMap && m.material.roughnessMap && m.material.map)
            materials.push(m.material.name)
        })
        return materials
      }), Array(id === 'king_M2' ? 9 : 8).fill(name))
    }
    result[id] = {}
    for (const [name, c] of Object.entries(clips)) {
      if (await page.inputValue('#task') !== name) await select('task', name)
      await ready()
      const label = id + '-' + name
      const data = result[id][name] = await page.evaluate(measure, { name, rows: tracks.slice(c.start, c.end + 1), clip: c })
      console.log(label, data)
      assert.ok(data.peakMm < .005 && data.slipMm <= (name === 'Walk' ? 1.2 : 1.8), label)
      for (const [frame, angle, zoom = 'full', index = 0] of views[name] ?? [[0, -35]]) {
        await select('angle', angle)
        await select('zoom', zoom)
        await page.selectOption('#layer', { index })
        await page.evaluate(f => window.trialQA.draw(f), frame)
        await page.screenshot({ path: fileURLToPath(new URL([label, frame, angle, zoom].join('-') + '.png', out)) })
      }
      const center = { Walk: 46, SeatedCheek: 105, LiftLeft: 28 }[name]
      if (center) {
        for (const speed of [1, -1, .25, -.25]) {
          await playback(label, center, speed, id === ids[0] && speed === 1 && name !== 'SeatedCheek')
        }
      }
    }
  }
  assert.deepEqual(result.errors, [])
} finally {
  await browser.close()
  await writeFile(new URL('result.json', out), JSON.stringify(result, null, 2))
}
