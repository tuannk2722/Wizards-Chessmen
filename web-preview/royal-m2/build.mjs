// Package the material review with separate King motion when available. No changes to the library.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import validator from 'gltf-validator'
import { build } from 'vite'
import { hash, unpack } from '../scripts/glb.mjs'

const take = process.argv[2]
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const root = new URL('../../', import.meta.url)
const dest = new URL('artifacts/royal-m2/' + take + '/', root)
const json = async (path, dir = root) => JSON.parse(await readFile(new URL(path, dir)))
async function checked(path, sha, dir = root) {
  const bytes = await readFile(new URL(path, dir))
  assert.equal(hash(bytes), sha, path)
  return bytes
}

function skeleton({ doc, view }) {
  assert.equal(doc.skins.length, 1)
  const { joints, inverseBindMatrices } = doc.skins[0]
  return {
    bind: hash(view(doc.accessors[inverseBindMatrices].bufferView)),
    bones: joints.map(i => {
      const { name, children, translation, rotation, scale } = doc.nodes[i]
      return { name, children: children?.map(j => doc.nodes[j].name), translation, rotation, scale }
    })
  }
}

async function pack(piece) {
  const dir = new URL(piece + '/', dest)
  const library = new URL('assets/animations/humanoid/' + piece + (piece === 'king' ? '/20/' : '/'), root)
  const baseline = piece === 'queen' ? '-20' : ''
  const manifest = await json('manifest' + baseline + '.json', library)
  const meta = await json('preview.json', dir)
  const old = await checked('model' + baseline + '.glb', manifest.model.sha256, library)
  const bytes = await checked('model.glb', meta.glb, dir)
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 4)))
  const original = unpack(old)
  const model = unpack(bytes)
  const { doc, view } = model
  const skin = skeleton(model)
  const baselineSkin = skeleton(original)
  if (meta.stage) {
    const hierarchy = s => s.bones.map(({ name, children }) => [name, children])
    assert.deepEqual(hierarchy(skin), hierarchy(baselineSkin))
    assert.equal(skin.bind, baselineSkin.bind)
  } else assert.deepEqual(skin, baselineSkin)
  assert.equal(skin.bones.length, piece === 'queen' ? 62 : 63)
  assert.equal(doc.meshes.length, piece === 'queen' ? 8 : 9)
  const key = 'KHR_materials_variants'
  assert.deepEqual(doc.extensions[key].variants.map(v => v.name), ['Ivory', 'Crimson'])
  assert.deepEqual(doc.materials.map(m => m.name), ['Ivory', 'Crimson'])
  assert.deepEqual(doc.materials[1].pbrMetallicRoughness.baseColorFactor, [.41, .048, .074, 1])
  assert.deepEqual(doc.images.map(i => i.name).sort(), ['ivory', 'normal', 'roughness'])
  for (const image of doc.images) {
    const data = view(image.bufferView)
    const size = image.name === 'normal' ? 2048 : 1024
    assert.equal(data.readUInt32BE(16), size)
    assert.equal(data.readUInt32BE(20), size)
    if (image.name !== 'roughness') assert.equal(hash(data), meta.textures[image.name + '.png'])
  }
  for (const mat of doc.materials) {
    const p = mat.pbrMetallicRoughness
    assert.equal(p.metallicFactor, 0)
    const textures = [p.baseColorTexture, mat.normalTexture, p.metallicRoughnessTexture]
    assert.deepEqual(textures.map(t => doc.images[doc.textures[t.index].source].name),
      ['ivory', 'normal', 'roughness'])
  }
  let triangles = 0
  for (const mesh of doc.meshes) {
    const before = original.doc.meshes.find(m => m.name === mesh.name)
    assert.deepEqual(mesh.extras?.targetNames, before.extras?.targetNames)
    assert.equal(mesh.primitives.length, 1)
    const [p] = mesh.primitives
    assert.equal(p.material, 0)
    assert.deepEqual(p.extensions[key].mappings, [0, 1].map(i => ({material:i, variants:[i]})))
    for (const attribute of ['POSITION','NORMAL','TANGENT','TEXCOORD_0','JOINTS_0','WEIGHTS_0'])
      assert.ok(doc.accessors[p.attributes[attribute]], attribute)
    const count = doc.accessors[p.indices].count / 3
    assert.equal(count, meta.layers[mesh.name].triangles)
    triangles += count
  }
  const clips = {}, labels = {}
  for (const [name, entry] of Object.entries(manifest.clips)) {
    assert.match(entry.file, /^[A-Za-z]+\/[A-Za-z]+\.json\.gz$/)
    const clip = clips[name] = JSON.parse(gunzipSync(await checked(entry.file, entry.sha256, library)))
    for (const track of clip.tracks) {
      const target = track.name.split('.')[0]
      assert.ok(doc.nodes.some(node => node.name === target), track.name)
    }
    labels[name] = entry.label
  }
  assert.equal(Object.keys(clips).length, piece === 'queen' ? 16 : 1)
  let stage
  if (piece === 'king' && meta.stage) {
    stage = (await checked('stage.glb', meta.stage, dir)).toString('base64')
    Object.assign(labels, { Walk: 'Đi bộ', TurnLeft: 'Quay trái', TurnRight: 'Quay phải',
      Idle: 'Đứng nghỉ', Posture: 'Ngồi và đứng lên', Handle: 'Nắm chuôi kiếm' })
  }
  console.log(piece, triangles, bytes.length, skin.bind)
  await writeFile(new URL('validator.json', dir), JSON.stringify({ issues, triangles,
    bytes: bytes.length, bind: skin.bind, clips: Object.keys(meta.ranges || clips) }, null, 2))
  return { stage, ranges: meta.ranges, model: bytes.toString('base64'), old: old.toString('base64'), clips, labels, triangles }
}

const lock = await json('assets/characters/knight/runtime.json')
const knight = await checked('artifacts/knight-runtime/r6/48/knight.glb', lock.sha256['knight.glb'])
const data = { queen: await pack('queen'), king: await pack('king'),
  knight: { model: knight.toString('base64'), triangles: 48000 } }
const local = path => fileURLToPath(new URL(path, import.meta.url))
const result = await build({
  root: local('./'), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: local('viewer.js'), formats: ['iife'], name: 'Royal' } }
})
const html = await readFile(local('index.html'), 'utf8')
const script = 'window.royal=' + JSON.stringify(data).replaceAll('<', '\\u003c') + ';\n' + result[0].output[0].code
await writeFile(new URL('index.html', dest), html.replace('<!-- bundle -->', () =>
  '<script>' + script + '</script>'))
