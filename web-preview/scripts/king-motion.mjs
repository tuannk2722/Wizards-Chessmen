import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import validator from 'gltf-validator'
import { build } from 'vite'
import { checkKingMotion, hash } from './contract.mjs'

const root = new URL('../', import.meta.url)
const trial = process.argv[2] === '--normal-trial'
const tier = trial ? '20' : process.argv[2]
if (tier) assert.match(tier, /^(12|16|20)$/)
const dir = trial ? new URL('../artifacts/step0/normal/20/', root) : new URL('../validation/latest/' + (tier ? 'king-4d/' + tier : 'king-4c') + '/', root)
const read = name => readFile(new URL(name, dir))
const report = JSON.parse(await read('motion.json'))
const bytes = await read('motion.glb')
const lock = tier === '20'
  ? JSON.parse(await readFile(new URL('../assets/characters/king/runtime-4d.json', root)))
  : null
const counts = tier === '20' ? JSON.parse(await read('triangles.json')) : null
const doc = checkKingMotion(bytes, report, trial ? undefined : tier, counts, lock)
if (trial) {
  assert.deepEqual(counts, { ...lock.triangles, ...lock.props })
  const image = doc.images[0], view = doc.bufferViews[image.bufferView]
  const start = 28 + bytes.readUInt32LE(12) + (view.byteOffset ?? 0)
  assert.equal(hash(bytes.subarray(start, start + view.byteLength)), hash(await read('normal.png')))
  for (const mesh of doc.meshes) {
    const [p] = mesh.primitives
    assert.equal(doc.accessors[p.indices].count / 3, counts[mesh.name])
    if (['Body', 'HairBeard', 'Crown', 'Tunic'].includes(mesh.name)) {
      assert.equal(doc.materials[p.material].normalTexture.index, 0)
      assert.ok('TEXCOORD_0' in p.attributes && 'TANGENT' in p.attributes)
    } else assert.equal(doc.materials[p.material].normalTexture, undefined)
  }
}
assert.equal(hash(await read('motion.blend')), report.blend)
for (const [key, sha] of Object.entries(report.inputs)) {
  const name = key.startsWith('characters/') ? 'rig.blend' : 'model.blend'
  assert.equal(hash(await readFile(new URL('../assets/' + key + '/' + name, root))), sha)
}
assert.equal(doc.skins.length, 1)
assert.equal(doc.skins[0].joints.length, 63)
assert.equal(doc.animations.length, 1)
assert.equal(doc.nodes.filter(node => node.skin === 0).length, 9)
const animation = doc.animations[0]
const tracks = animation.channels.map(c => [doc.nodes[c.target.node].name, c.target.path])
for (const name of ['Robe', 'Cloak']) assert.ok(tracks.some(([n, p]) => n === name && p === 'weights'))
for (const name of ['Root', 'Foot_R', 'Hand_R', 'Thumb_03_R']) assert.ok(tracks.some(([n]) => n === name))
const { issues } = await validator.validateBytes(bytes, { maxIssues: 25 })
await writeFile(new URL('validator.json', dir), JSON.stringify(issues, null, 2))
assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 3)))
const bundle = await build({
  root: fileURLToPath(root), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/king.js', formats: ['iife'], name: 'KingStudy' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const template = await readFile(new URL('study/king.html', root), 'utf8')
const html = template.replaceAll('4A', trial ? 'Thử pháp tuyến · 20k' : tier ? '4D · ' + tier + 'k' : '4C').replaceAll('Kiểm tra hình thể', 'Chuyển động')
  .replace('id="asset"', 'id="asset" hidden')
  .replace('Kích thước toàn khối', 'Kích thước dáng gốc')
  .replace('</style>', `
    #clip{width:100%;color:#efc98e}#play{min-width:74px}
    #time{width:100%;margin-top:10px;cursor:pointer}
    #clock{font-size:13px;font-variant-numeric:tabular-nums;color:#bed0cb}
    #panel nav{margin:10px 0}#play{background:#714b29;border-color:#bc9465}
    #layers label{min-height:28px}
    canvas{height:clamp(450px,calc(100dvh - 144px),950px)}
    @media(max-width:760px){canvas{height:43dvh;min-height:260px}}
    </style>`)
  .replace('<!-- rig -->', `<h2>Bài kiểm tra</h2>
    ${trial ? '<label><input type="checkbox" id="normal" checked> Bản đồ pháp tuyến 1K</label>' : ''}
    <select id="clip" aria-label="Chuyển động"></select>
    <input id="time" aria-label="Khung" type="range" step="1">
    <div id="clock"></div><nav><button id="play">Phát</button>
      <select id="speed" aria-label="Tốc độ">
        <option value="1">1×</option><option value="0.5">0,5×</option><option value="0.25">0,25×</option>
      </select>
      <label><input type="checkbox" id="reverse">Ngược</label>
    </nav><label><input type="checkbox" id="props" checked>Đạo cụ</label>`)
await writeFile(new URL('index.html', dir), html.replace('<!-- viewer -->', () =>
  '<script type="application/octet-stream" id="glb-king">' + bytes.toString('base64') + '</script>' +
  '<script type="application/json" id="motion-data">' + JSON.stringify(report.clips) + '</script>' +
  '<script>' + script + '</script>'))
