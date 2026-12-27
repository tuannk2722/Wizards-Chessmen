// Pack a self-contained comparison from the two inputs and sample both skins.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import validator from 'gltf-validator'
import { checkMountedMotion } from './knight-samples.mjs'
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
const results = checkMountedMotion({ scene, animations }, meta)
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
