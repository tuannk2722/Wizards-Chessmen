import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import validator from 'gltf-validator'
import { Vector3 } from 'three'
import { build } from 'vite'
import { unpack } from './glb.mjs'
import approved from '../../assets/characters/king/lap.json' with {type:'json'}

const [take, level] = process.argv.slice(2)
assert.match(take ?? '', /^[a-z0-9-]+$/)
assert.notEqual(take,approved.take,'Chọn lượt mới để giữ bản Vua đã duyệt')
assert.ok(['master', 'm2'].includes(level))
const root = new URL('../', import.meta.url)
const dir = new URL(`../artifacts/king-lap/${take}/${level}/`, root)
const bytes = await readFile(new URL('king-source.glb', dir))
// A collapsed UV triangle can leave an undefined tangent on the frozen cloak.
// Complete the orthonormal frame without changing UVs, positions or normals.
const { doc, view } = unpack(bytes)
function floats (index, width) {
  const acc = doc.accessors[index]
  const data = view(acc.bufferView)
  assert.ok(!acc.byteOffset && !acc.sparse && !doc.bufferViews[acc.bufferView].byteStride)
  assert.equal(acc.componentType, 5126)
  assert.equal(data.byteLength, 4 * width * acc.count)
  return new Float32Array(data.buffer, data.byteOffset, width * acc.count)
}
for (const mesh of doc.meshes) {
  for (const { attributes } of mesh.primitives) {
    if (attributes.TANGENT == null) continue
    const t = floats(attributes.TANGENT, 4)
    const normals = floats(attributes.NORMAL, 3)
    for (let i = 0; i < t.length; i += 4) {
      if (t[i] || t[i + 1] || t[i + 2]) continue
      const n = new Vector3().fromArray(normals, i / 4 * 3)
      const axis = Math.abs(n.y) < .9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
      axis.cross(n).normalize().toArray(t, i)
      console.log('Tangent fallback', mesh.name)
    }
  }
}
const { issues } = await validator.validateBytes(new Uint8Array(bytes), { maxIssues: 30 })
await writeFile(new URL('validator.json', dir), JSON.stringify(issues, null, 2))
assert.equal(issues.numErrors, 0)
await writeFile(new URL('king.glb', dir), bytes)
const { scale, handsSelf, lapSelf, leftMm, lapMm, handMm, pitchDeg, forwardDeg, floorMm, armrestMm, cloakPairs } =
  JSON.parse(await readFile(new URL('checks.json', dir)))
assert.equal(handsSelf, 0)
assert.equal(lapSelf, 0)
assert.equal(cloakPairs.Body, 0)
assert.equal(Object.keys(armrestMm).length, 2)
assert.ok(leftMm >= 15 && leftMm <= 20)
assert.equal(Object.keys(handMm).length, 12)
assert.equal(Object.keys(lapMm).length, 3)
assert.ok(Math.abs(floorMm) < .01 && pitchDeg >= 5 && pitchDeg <= 10 && forwardDeg >= 10 && forwardDeg <= 15)
for (const [key, distance] of Object.entries({ ...handMm, ...lapMm, ...armrestMm })) {
  assert.ok(distance >= -.15 && distance <= 0, key + ' ' + distance)
}
const mm = (...p) => p.map(n => n * scale)
const lap = {
  target: mm(0, -14, 42), extent: 94 * scale,
  props: {
    SwordMesh: ['Kiếm', 0xd5ad6a], ScabbardMesh: ['Bao kiếm', 0x789591],
    KingThroneMesh: ['Ngai', 0x95775f]
  },
  views: {
    three: ['Góc bàn cờ', -37, mm(0, -14, 42), 98 * scale, .68],
    lap: ['Kiếm trên đùi', 0, mm(3, -26, 40), 60 * scale, .57],
    mantle: ['Choàng hai vai', 0, mm(0, -8, 49), 55 * scale, .14],
    mantleR: ['Choàng bên phải', -65, mm(-16, -6, 49), 32 * scale, .05],
    mantleL: ['Choàng bên trái', 65, mm(16, -6, 49), 32 * scale, .05],
    grip: ['Tay phải · Chuôi', -18, mm(-14, -24, 41), 17 * scale, -.25],
    support: ['Tay trái · Bao', 26, mm(14, -29, 39), 17 * scale, .08],
    folds: ['Vải trên gối', 0, mm(0, -27, 37), 38 * scale, 2],
    under: ['Dưới hai tay', 0, mm(0, -26, 40), 54 * scale, -.68],
    cuffR: ['Ống tay phải', -32, mm(-14, -19, 42), 22 * scale, -.68],
    cuffL: ['Ống tay trái', 28, mm(14, -21, 41), 22 * scale, -.68],
    hem: ['Dưới gấu áo', -32, mm(0, -24, 12), 48 * scale, -1.9],
    bottom: ['Đáy', 0, mm(0, -14, 20), 76 * scale, -40]
  }
}
const bundle = await build({
  root: fileURLToPath(root), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/king.js', formats: ['iife'], name: 'KingStudy' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const html = (await readFile(new URL('study/king.html', root), 'utf8'))
  .replaceAll('4A', `${level.toUpperCase()} · ${scale * 100}% · ${take}`)
  .replaceAll('Kiểm tra hình thể', 'Kiếm trên đùi')
  .replace('id="asset"', 'id="asset" hidden')
await writeFile(new URL('index.html', dir), html.replace('<!-- viewer -->', () =>
  '<script type="application/octet-stream" id="glb-king">' + bytes.toString('base64') + '</script>' +
  '<script type="application/json" id="lap-data">' + JSON.stringify(lap) + '</script>' +
  '<script>' + script + '</script>'))
