import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import validator from 'gltf-validator'
import { hash, unpack } from './glb.mjs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { checkMountedMotion } from './knight-samples.mjs'

const lock = JSON.parse(await readFile(new URL('../../assets/characters/knight/runtime.json', import.meta.url)))
assert.equal(lock.status, 'approved')
const [take = 'r6', level = String(lock.level), flag] = process.argv.slice(2)
const verify = flag === '--verify' || process.argv.length === 2
assert.ok(!flag || verify)
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
assert.match(level, /^(24|36|48)$/)
const web = new URL('../', import.meta.url)
const dir = new URL('../artifacts/knight-runtime/' + take + '/' + level + '/', web)
const read = (name) => readFile(new URL(name, dir))
const model = await read('knight.glb')
const meta = JSON.parse(await read('preview.json'))
assert.equal(hash(model), meta.glbSha256)
assert.equal(
  hash(await readFile(new URL('../assets/masters/m3b/centered/knight.blend', web))),
  meta.sourceSha256
)
const { doc, view } = unpack(model)
const { issues } = await validator.validateBytes(model)
assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 4)))
assert.equal(doc.meshes.length, 12)
assert.equal(doc.skins.length, 1)
assert.equal(doc.skins[0].joints.length, 42)
assert.equal(doc.nodes[doc.skins[0].joints[0]].name, 'KnightRoot')
assert.equal(doc.images.length, 3)
const textures = {}
for (const image of doc.images) {
  const data = view(image.bufferView)
  const name = image.name
  textures[name] = { sha256: hash(data), width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
  const size = name === 'normal' ? 2048 : 1024
  assert.equal(textures[name].width, size)
  assert.equal(textures[name].height, size)
  if (name !== 'roughness') assert.equal(textures[name].sha256, meta.textures[name + '.png'])
}
assert.deepEqual(Object.keys(textures).sort(), ['ivory', 'normal', 'roughness'])
assert.deepEqual(
  doc.materials.map((m) => m.name),
  ['Ivory', 'Crimson']
)
for (const m of doc.materials) {
  const p = m.pbrMetallicRoughness
  assert.equal(p.metallicFactor, 0)
  assert.equal(
    new Set([p.baseColorTexture.index, p.metallicRoughnessTexture.index, m.normalTexture.index]).size,
    3
  )
}
let triangles = 0
for (const mesh of doc.meshes) {
  const [p] = mesh.primitives
  assert.deepEqual(
    p.extensions.KHR_materials_variants.mappings.map((x) => x.material),
    [0, 1]
  )
  triangles += doc.accessors[p.indices].count / 3
  for (const name of ['POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'])
    assert.ok(doc.accessors[p.attributes[name]], name)
}
assert.equal(triangles, meta.triangles)
// Node has no DOM image decoder. Chrome checks the actual PBR images separately.
const loader = new GLTFLoader().register(() => ({
  name: 'SkinOnly',
  loadTexture: () => Promise.resolve(null)
}))
const results = checkMountedMotion(
  await loader.parseAsync(model.buffer.slice(model.byteOffset, model.byteOffset + model.length), ''),
  meta
)
const poses = [
  [48, 'Tại chỗ', { PawStudy: 12 }],
  [87, 'Chồm tại chỗ', { Lean: 17, RearStudy: 31, Recover: 66 }],
  [84, 'Tiến 60 mm', { JumpStudy: 21, Brace: 43 }],
  [92, 'Xoay phải 180°', { TurnEnd: 54, Brace: 60, KickStudy: 74 }],
  [87, 'Chồm và giáng móng tại chỗ', { Tuck: 47, Extend: 49, Sweep: 54, Land: 63 }],
  [66, 'Hất đầu tại chỗ', { TossStudy: 25 }]
]
assert.deepEqual(
  doc.animations.map((a) => a.name),
  Object.keys(meta.clips)
)
const clips = doc.animations.map((a, i) => {
  const [end, motion, events] = poses[i]
  for (const s of a.samplers) {
    const t = doc.accessors[s.input]
    assert.ok(Math.abs(t.max[0] * 30 - end) < 0.001 && t.min[0] === 0)
  }
  return {
    name: a.name,
    start: 0,
    end,
    duration: end / 30,
    motion,
    loop: false,
    markers: Object.entries({ Start: 0, ...events, End: end }).map(([name, frame]) => ({
      name,
      frame,
      seconds: frame / 30
    }))
  }
})
const manifest = {
  file: 'knight.glb',
  sha256: meta.glbSha256,
  bytes: model.length,
  source: meta.sourceSha256,
  horse: meta.horseSha256,
  triangles,
  textures,
  root: 'KnightRoot',
  fps: 30,
  pose: 'Kỵ sĩ ngồi, giữ giáo và khiên, chân trên bàn đạp ở cả hai đầu clip',
  clips
}
if (verify) assert.equal(lock.level, Number(level))
if (Number(level) === lock.level) {
  assert.equal(lock.sha256['knight.glb'], hash(model))
  assert.equal(lock.source, meta.sourceSha256)
  assert.equal(lock.horse, meta.horseSha256)
  assert.deepEqual(
    lock.triangles,
    Object.fromEntries(Object.entries(meta.meshes).map(([name, m]) => [name, m.triangles]))
  )
  assert.deepEqual(
    lock.embedded,
    Object.fromEntries(Object.entries(textures).map(([name, t]) => [name, t.sha256]))
  )
}
if (verify) {
  assert.deepEqual(JSON.parse(await read('manifest.json')), manifest)
  assert.ok((await read('index.html')).toString().includes(model.toString('base64')))
  console.log('Mã · Khớp khóa đã duyệt', level)
  process.exit(0)
}
const bundle = await build({
  root: fileURLToPath(web),
  configFile: false,
  publicDir: false,
  build: { write: false, lib: { entry: 'study/knight.js', formats: ['iife'], name: 'KnightRuntime' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const panel = `<section>
<h2>Đá chạm <select id="faction" aria-label="Phe"><option>Ivory</option><option>Crimson</option></select></h2>
<label><input id="relief" type="checkbox" checked>Normal map</label>
<label><input id="wire" type="checkbox">Lưới tam giác</label>
<select id="clip" aria-label="Động tác"></select>
<h2>Khung <span id="number"></span></h2>
<input id="pose" type="range" min="0" step=".5" value="0" aria-label="Khung">
<nav><button id="play">Phát</button>
<select id="speed" aria-label="Tốc độ"><option value="1">1×</option><option value=".25">0,25×</option><option value="-.25">−0,25×</option><option value="-1">−1×</option></select></nav>
</section>`
const html = (await readFile(new URL('study/knight.html', web), 'utf8'))
  .replaceAll('Duyệt hình thể', 'Runtime ' + level + 'k')
  .replace('<aside>', '<aside>' + panel)
  .replace(
    '</style>',
    `aside{padding:14px 18px}label{min-height:27px}section{border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:14px}
  #clip,#pose{width:100%;margin:8px 0}aside select,aside button{padding:6px}
  @media(min-width:761px){main{height:calc(100dvh - 145px);flex:auto}aside{overflow:auto}}</style>`
  )
  .replace(
    '<!-- viewer -->',
    () =>
      '<script type="application/octet-stream" id="model">' +
      model.toString('base64') +
      '</script><script>' +
      script +
      '</script>'
  )
for (const [name, data] of Object.entries({
  'motion.json': JSON.stringify(results),
  'manifest.json': JSON.stringify(manifest, null, 2),
  'validator.json': JSON.stringify(issues, null, 2),
  'index.html': html
}))
  await writeFile(new URL(name, dir), data, { flag: 'wx' })
