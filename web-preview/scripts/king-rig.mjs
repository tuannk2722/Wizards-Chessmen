import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import validator from 'gltf-validator'
import { build } from 'vite'
import { hash } from './contract.mjs'

const root = new URL('../', import.meta.url)
const dir = new URL('../validation/latest/king-4b/', root)
const report = JSON.parse(await readFile(new URL('rig.json', dir)))
const data = await readFile(new URL('king.glb', dir))
assert.equal(hash(data), report.sha256)
assert.equal(hash(await readFile(new URL('../assets/characters/king/rig.blend', root))), report.rig)
const checked = await validator.validateBytes(data)
assert.equal(checked.issues.numWarnings + checked.issues.numErrors, 0, JSON.stringify(checked.issues.messages.slice(0, 2)))
const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)))
assert.equal(gltf.skins.length, 1)
assert.ok(!gltf.animations)
const nodes = gltf.nodes
const bones = gltf.skins[0].joints.map(i => nodes[i])
assert.deepEqual(bones.map(b => b.name).sort(), Object.keys(report.parents).sort())
for (const bone of bones) {
  const parent = bones.find(p => p.children?.includes(nodes.indexOf(bone)))
  assert.equal(parent?.name ?? null, report.parents[bone.name])
}
const layers = nodes.filter(n => n.mesh != null)
assert.deepEqual(layers.map(n => n.name).sort(), Object.keys(report.poses.rest.bounds).sort())
for (const node of layers) {
  assert.equal(node.skin, 0)
  for (const { attributes: a } of gltf.meshes[node.mesh].primitives) {
    assert.ok(a.JOINTS_0 != null && a.WEIGHTS_0 != null && a.WEIGHTS_1 == null)
  }
}
const bundle = await build({
  root: fileURLToPath(root), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/king.js', formats: ['iife'], name: 'KingStudy' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const html = (await readFile(new URL('study/king.html', root), 'utf8'))
  .replaceAll('4A', '4B').replaceAll('Kiểm tra hình thể', 'Master Rig')
  .replace('id="asset"', 'id="asset" hidden')
  .replace('Kích thước toàn khối', 'Kích thước dáng gốc')
  .replace('<!-- rig -->', `<label for="probe">Kiểm tra khớp</label>
    <select id="probe">
      <option value="rest">Dáng gốc</option>
      <option value="arms">Khuỷu, cổ tay và ngón</option>
      <option value="IK_Hand_L">IK tay trái</option>
      <option value="IK_Foot_R">IK chân phải</option>
      <option value="support">Hai chân trụ</option>
    </select>
    <label><input type="checkbox" id="bones">Hiện xương</label>`)
await writeFile(new URL('validator.json', dir), JSON.stringify(checked.issues, null, 2))
await writeFile(new URL('index.html', dir), html.replace('<!-- viewer -->', () =>
  '<script type="application/octet-stream" id="glb-king">' + data.toString('base64') + '</script>' +
  '<script type="application/json" id="rig-data">' + JSON.stringify(report.poses) + '</script>' +
  '<script>' + script + '</script>'))
