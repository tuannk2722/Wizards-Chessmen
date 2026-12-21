import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const round = process.argv[2] ?? String(Date.now())
assert.match(round, /^[a-zA-Z0-9_-]+$/)
const root = new URL('../../', import.meta.url)
// Check the actual triangle corners before Blender reconstructs the skin.
async function geometry(phase) {
  const bytes = await readFile(new URL('validation/latest/king-' + phase + '/king.glb', root))
  const length = bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.subarray(20, 20 + length))
  function values(id, width) {
    const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView]
    assert.ok(!view.byteStride && !a.sparse)
    const ArrayType = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType]
    return new ArrayType(bytes.buffer, bytes.byteOffset + 28 + length + (view.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * width)
  }
  return Object.fromEntries(gltf.meshes.map(mesh => {
    assert.equal(mesh.primitives.length, 1)
    const [p] = mesh.primitives
    const xyz = values(p.attributes.POSITION, 3), indices = values(p.indices, 1)
    const corners = new Float32Array(3 * indices.length)
    for (let i = 0; i < corners.length; i++) corners[i] = xyz[3 * indices[Math.floor(i / 3)] + i % 3]
    return [mesh.name, Buffer.from(corners.buffer)]
  }))
}
const original = await geometry('4a'), rigged = await geometry('4b')
assert.deepEqual(Object.keys(original).sort(), Object.keys(rigged).sort())
for (const name of Object.keys(original)) assert.ok(original[name].equals(rigged[name]), 'Changed rest mesh ' + name)

const dir = new URL('artifacts/king-4b-web/' + round + '/', root)
await mkdir(new URL('../', dir), { recursive: true })
await mkdir(dir)
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = [], bounds = {}
try {
  const page = await browser.newPage({ viewport: { width: 926, height: 790 } })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) })
  await page.goto(new URL('validation/latest/king-4b/index.html', root).href, { timeout: 90000 })
  await page.waitForSelector('body[data-ready="king"]', { timeout: 45000 })
  const canvas = page.locator('canvas')
  const path = name => fileURLToPath(new URL(name + '.png', dir))
  const shot = async (label, view) => {
    await page.selectOption('#view', String(view))
    await canvas.screenshot({ path: path(label + '-' + view) })
  }
  const angles = [0, 45, 90, 135, 180, 225, 270, 315]
  const before = await canvas.screenshot()
  await page.check('#bones')
  assert.notDeepEqual(await canvas.screenshot(), before)
  await page.screenshot({ path: path('controls'), fullPage: true })
  await page.uncheck('#bones')
  for (const [id, views] of Object.entries({
    rest: [...angles, 'face', 'hem', 'bottom', 'cuffL', 'cuffR'],
    arms: [0, 45, 90, 180, 270, 315, 'armL', 'armR'],
    IK_Hand_L: [0, 45, 90, 'armL'],
    IK_Foot_R: [0, 270, 'hem'],
    support: [0, 90, 180, 'hem']
  })) {
    await page.selectOption('#probe', id)
    const err = await page.getAttribute('#probe', 'data-error-mm')
    assert.ok(err && Number(err) < .002)
    bounds[id] = Number(err)
    if (id !== 'rest') assert.notDeepEqual(await canvas.screenshot(), before)
    for (const view of views) await shot(id, view)
    await page.uncheck('#clothes')
    await page.uncheck('#Crown')
    await page.uncheck('#HairBeard')
    for (const view of [0, 90, 270, 180, ...(id === 'arms' ? ['armL', 'armR'] : [])]) {
      await shot(id + '-body', view)
    }
    await page.click('#reset')
    assert.equal(await page.inputValue('#probe'), 'rest')
    assert.equal(await page.locator('#layers input:checked').count(), 9)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.selectOption('#probe', 'arms')
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.screenshot({ path: path('mobile'), fullPage: true })
  assert.deepEqual(errors, [])
  console.log(browser.version(), bounds)
  await writeFile(new URL('browser.json', dir), JSON.stringify({ chrome: browser.version(), bounds, errors }, null, 2))
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
