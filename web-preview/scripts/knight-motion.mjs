// Pack a self-contained comparison from the two inputs and sample both skins.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import validator from 'gltf-validator'
import { AnimationMixer, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { hash, unpack } from './glb.mjs'

const [take, path] = process.argv.slice(2)
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const web = new URL('../', import.meta.url)
const dir = new URL('../artifacts/knight-motion/' + take + '/', web)
const read = async (name) => JSON.parse(await readFile(new URL(name, dir)))
const bytes = await readFile(new URL('knight.glb', dir))
const horse = await readFile(path)
const meta = await read('preview.json')
assert.equal(hash(horse), meta.horseSha256)
assert.equal(hash(bytes), meta.glbSha256)
const master = await read('master.json')
assert.equal(master.sourceSha256, meta.sourceSha256)
assert.equal(
  hash(await readFile(new URL('../assets/masters/m3b/centered/knight.blend', web))),
  meta.sourceSha256
)
assert.equal(master.horseSha256, meta.horseSha256)
const { doc } = unpack(bytes)
assert.equal(doc.skins[0].joints.length, 42)
assert.equal(doc.meshes.length, 12)
assert.deepEqual(
  doc.animations.map((a) => a.name),
  Object.keys(meta.clips)
)
const { issues } = await validator.validateBytes(bytes)
assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 4)))
const { scene, animations } = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
  ''
)
const mixer = new AnimationMixer(scene)
const meshes = scene.children.filter((m) => m.isSkinnedMesh)
assert.equal(meshes.length, 12)
assert.equal(
  meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0),
  meta.triangles
)
const mount = scene.getObjectByName('horse')
const soles = []
for (const mesh of meshes) {
  const { skinWeight, skinIndex } = mesh.geometry.attributes
  const rigid = !mesh.userData.name.startsWith('knight_rider.') && mesh !== mount
  for (let i = 0; i < skinWeight.count; i++) {
    let sum = 0
    for (let j = 0; j < 4; j++) {
      const w = skinWeight.getComponent(i, j)
      assert.ok(w >= 0 && w <= 1 && skinIndex.getComponent(i, j) < 42)
      sum += w
    }
    assert.ok(Math.abs(sum - 1) < 1e-5)
    if (rigid) assert.ok(skinWeight.getX(i) === 1 && skinIndex.getX(i) === skinIndex.getX(0))
  }
}
const pos = mount.geometry.attributes.position
for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.004) soles.push(i)
const point = new Vector3()
const results = {}
const limbs = ['Fore_L', 'Fore_R', 'Hind_L', 'Hind_R']
const paired = [
  ['seat', 'horse'],
  ['seat', 'knight_rider.figure'],
  ['knight_spear', 'knight_rider.figure'],
  ['knight_shield', 'knight_rider.figure'],
  ...['L', 'R'].flatMap((s) => [
    ['frame' + s, 'knight_rider.figure'],
    ['frame' + s, 'strap' + s],
    ['seat', 'strap' + s]
  ])
]
// Capture the two closest rest vertices around each load-bearing interface.
// The Blender BVH report checks the full face pairs independently.
const targets = [
  [-1, -3, 41],
  [-1, 4, 44],
  [-15.4, -4.5, 47],
  [10, -8.8, 54.5],
  [13, -7, 27],
  [12, -4, 32],
  [10, -3, 40],
  [-15, -7, 27],
  [-14, -4, 32],
  [-12, -3, 40]
]
const probes = paired.flatMap(([a, b], j) => {
  const space = scene.getObjectByName(
    a === 'knight_spear' ? 'Spear' : a === 'knight_shield' ? 'Shield' : 'Saddle'
  )
  const [x, y, z] = targets[j]
  const target = new Vector3(x, z, -y).multiplyScalar(0.001)
  return [a, b].map((name) => {
    const mesh = meshes.find((m) => m.userData.name === name)
    const attr = mesh.geometry.attributes.position
    let dist = Infinity,
      index
    for (let k = 0; k < attr.count; k++) {
      const d = point.fromBufferAttribute(attr, k).distanceToSquared(target)
      if (d < dist) {
        dist = d
        index = k
      }
    }
    return { mesh, index, space, pair: a + '/' + b }
  })
})
for (const clip of animations) {
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1)
  action.clampWhenFinished = true
  action.play()
  const [name, start, end] = meta.clips[clip.name]
  const last = end - start + (name === 'Kick' ? meta.turn : 0)
  assert.ok(Math.abs(clip.duration * 30 - last) < 0.001)
  const row = (results[clip.name] = { last, floor: [], min: Infinity, step: 0 })
  const starts = new Map()
  row.slip = {}
  row.supports = {}
  let previous, initial
  for (let i = 0; i <= last * 2; i++) {
    mixer.setTime(i / 60)
    scene.updateMatrixWorld(true)
    for (const p of probes) {
      const v = p.mesh
        .getVertexPosition(p.index, new Vector3())
        .applyMatrix4(p.mesh.matrixWorld)
        .applyMatrix4(p.space.matrixWorld.clone().invert())
      p.initial ??= v
      row.supports[p.pair] = Math.max(row.supports[p.pair] ?? 0, v.distanceTo(p.initial) * 1000)
    }
    const floor = [Infinity, Infinity, Infinity, Infinity]
    for (const index of soles) {
      const j = (pos.getX(index) > -0.0013 ? 0 : 1) + (pos.getZ(index) > 0 ? 0 : 2)
      floor[j] = Math.min(floor[j], mount.getVertexPosition(index, point).y * 1000)
    }
    // Reset at liftoff. Do not report the deliberate scraping stroke as slip.
    if (i % 2 === 0)
      limbs.forEach((limb, j) => {
        if (name === 'Paw_Ground' && j === 0) return
        if (floor[j] > 0.015) {
          starts.delete(limb)
          return
        }
        const now = scene.getObjectByName('Hoof' + limb).getWorldPosition(new Vector3())
        if (!starts.has(limb)) starts.set(limb, now)
        row.slip[limb] = Math.max(row.slip[limb] ?? 0, now.distanceTo(starts.get(limb)) * 1000)
      })
    row.min = Math.min(row.min, ...floor)
    row.floor.push(floor.map((x) => +x.toFixed(3)))
    const joints = mount.skeleton.bones.map((b) => b.getWorldPosition(new Vector3()))
    initial ??= joints
    if (i === last * 2) row.endpointMm = Math.max(...joints.map((p, j) => p.distanceTo(initial[j]) * 1000))
    if (previous)
      joints.forEach((p, k) => {
        const delta = p.distanceTo(previous[k]) * 1000
        if (delta > row.step)
          Object.assign(row, { step: delta, joint: mount.skeleton.bones[k].name, frame: i / 2 })
      })
    previous = joints
  }
  console.log(
    clip.name,
    row.min,
    row.step,
    row.joint,
    row.frame,
    row.slip,
    Math.max(...Object.values(row.supports))
  )
  assert.ok(Math.max(...Object.values(row.supports)) < 0.001)
  assert.ok(Math.max(...Object.values(row.slip)) <= 1.2)
  if (['Rear', 'Mane_Toss', 'Paw_Ground'].includes(name))
    assert.ok(row.endpointMm < 0.001, clip.name + ' ' + row.endpointMm)
  action.stop()
}
const bundle = await build({
  root: fileURLToPath(web),
  configFile: false,
  publicDir: false,
  build: { write: false, lib: { entry: 'study/knight-motion.js', formats: ['iife'], name: 'KnightMotion' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const controls = `<section>
<select id="clip" aria-label="Động tác"></select>
<h2>Khung <span id="number"></span></h2>
<input id="pose" type="range" min="0" step=".5" value="0" aria-label="Khung">
<nav><button id="play">Phát</button>
<select id="speed" aria-label="Tốc độ"><option value="1">1×</option><option value=".25">0,25×</option><option value="-.25">−0,25×</option><option value="-1">−1×</option></select></nav>
<label><input type="checkbox" id="loop" checked>Lặp lại</label>
<label><input type="checkbox" id="compare" checked>So với horse.glb</label>
<label><input type="checkbox" id="bones">Hiện xương</label>
</section>`
const embed = (id, content) =>
  '<script type="application/octet-stream" id="' + id + '">' + content + '</script>'
const html = (await readFile(new URL('study/knight.html', web), 'utf8'))
  .replaceAll('Duyệt hình thể', 'Chuyển động')
  .replace('<aside>', '<aside>' + controls)
  .replace(
    '</figure>',
    '<small id="leftLabel" hidden>Mã · M2</small><small id="refLabel" hidden></small></figure>'
  )
  .replace(
    '</style>',
    `aside{padding:14px 18px}label{min-height:26px}
  aside button,aside select{padding:6px 8px}#pose,#clip{width:100%;margin-bottom:10px}
  section{border-bottom:1px solid var(--line);margin-bottom:14px;padding-bottom:8px}
  section nav{margin:4px 0 8px}figure small{position:absolute;left:3%;top:16px;pointer-events:none}
  #refLabel{left:53%}main{grid-template-columns:minmax(0,1fr) 290px}
  @media(min-width:761px){main{height:calc(100dvh - 145px);flex:auto}aside{overflow:auto}}
  </style>`
  )
  .replace(
    '<!-- viewer -->',
    () =>
      embed('motion', JSON.stringify(meta)) +
      embed('model', bytes.toString('base64')) +
      embed('horseRef', horse.toString('base64')) +
      '<script>' +
      script +
      '</script>'
  )
await writeFile(new URL('index.html', dir), html, { flag: 'wx' })
await writeFile(new URL('validation.json', dir), JSON.stringify({ issues, results }, null, 2), { flag: 'wx' })
