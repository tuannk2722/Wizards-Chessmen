import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { character, checkKingMotion, checkManifest, checkModel, hash } from '../scripts/contract.mjs'
import { compareGLB, unpack } from '../scripts/glb.mjs'
import { checkQueenAnimation, samples } from './samples.mjs'

const manifest = JSON.parse(await readFile('.draft/queen/manifest.json'))
const config = await readFile('../assets/characters/queen/character.json')
const seated = manifest.poses.find(p => p.id === 'seat')
const model = await readFile('.draft/queen/seat.glb')

test('rejects stale configuration, wrong axes, absent poses and unsafe paths', () => {
  checkManifest(manifest, config, 'queen')
  assert.throws(() => checkManifest(manifest, Buffer.from('{}'), 'queen'))
  for (const change of [{ upAxis: 'Z' }, { poses: [] }, { status: 'approved' }]) {
    assert.throws(() => checkManifest({ ...manifest, ...change }, config, 'queen'))
  }
  const copy = structuredClone(manifest)
  copy.poses[0].model = '../other.glb'
  assert.throws(() => checkManifest(copy, config, 'queen'))
})

test('rejects corrupt GLB, wrong triangle count and detached grip', async () => {
  const bad = model.subarray(0, 100)
  await assert.rejects(checkModel(bad, seated), /hash/)
  await assert.rejects(checkModel(bad, { ...seated, sha256: hash(bad) }))
  await assert.rejects(checkModel(model, { ...seated, triangles: 1 }))
  const nodes = { ...seated.nodes, Grip_L: 'QueenRoot' }
  await assert.rejects(checkModel(model, { ...seated, nodes }))
})


test('rejects the former four-mesh Queen and a stale seated sculpt', () => {
  const old = structuredClone(manifest)
  delete old.poses[0].layers.Crown
  assert.throws(() => checkManifest(old, config, 'queen'))
  const stale = structuredClone(manifest)
  stale.poses.find(p => p.id === 'seat').geometry = 'obsolete'
  assert.throws(() => checkManifest(stale, config, 'queen'))
})

test('rejects a substituted layer even with eight meshes, a detached sleeve and missing 20k normals', () => {
  const layers = JSON.parse(config).extensions.parts
  const gltf = {
    nodes: Object.keys(layers).map(name => ({ name, skin: 0 })),
    skins: [{ joints: Array.from({ length: 62 }, (_, i) => i) }],
    animations: [{}],
    materials: [{ name: 'QueenIvory', normalTexture: { index: 0 } }],
  }
  checkQueenAnimation(gltf, '20', layers)
  const sleeve = gltf.nodes.find(node => node.name === 'Sleeve_R')
  sleeve.name = 'Sleeve_L'
  assert.throws(() => checkQueenAnimation(gltf, '20', layers), /Wrong Queen layers/)
  sleeve.name = 'Sleeve_R'
  sleeve.skin = 1
  assert.throws(() => checkQueenAnimation(gltf, '20', layers), /Detached Queen layer/)
  sleeve.skin = 0
  delete gltf.materials[0].normalTexture
  assert.throws(() => checkQueenAnimation(gltf, '20', layers), /Missing 20k normals/)
})

test('does not silently overwrite a duplicate animation target when comparing tracks', () => {
  const channel = { target: { node: 0, path: 'translation' }, sampler: 0 }
  const gltf = {
    nodes: [{ name: 'ThroneRoot' }],
    animations: [{ channels: [channel], samplers: [{ input: 0, output: 1 }] }],
    accessors: ['SCALAR', 'VEC3'].map((type, bufferView) => ({ type, bufferView, componentType: 5126, count: 1 })),
    bufferViews: [{ byteOffset: 0 }, { byteOffset: 4 }],
  }
  const bytes = Buffer.alloc(28 + 16)
  const before = samples(bytes, gltf)
  bytes.writeFloatLE(1, 32)
  assert.notDeepEqual(samples(bytes, gltf), before)
  gltf.animations[0].channels.push(channel)
  assert.throws(() => samples(bytes, gltf), /Duplicate animation target/)
})

test('King 20k checks the approved GLB even if its local report is replaced', () => {
  const payload = Buffer.from(JSON.stringify({
    meshes: ['Body', 'Sword'].map((name, indices) => ({ name, primitives: [{ indices }] })),
    accessors: [{ count: 60 }, { count: 9 }]
  }))
  const bytes = Buffer.concat([Buffer.alloc(20), payload])
  bytes.writeUInt32LE(payload.length, 12)
  const report = { sha256: hash(bytes) }
  const lock = {
    level: 20, triangles: { Body: 20 }, props: { Sword: 3 },
    sha256: { 'motion.glb': report.sha256 }
  }
  const counts = { Body: 20, Sword: 3 }
  checkKingMotion(bytes, report, 20, counts, lock)
  checkKingMotion(bytes, report, 16)
  assert.throws(() => checkKingMotion(bytes, report, '20', counts, null), /approval/)
  assert.throws(() => checkKingMotion(bytes, report, 20, { ...counts, Sword: 4 }, lock))
  const wrong = { ...lock, triangles: { Body: 21 } }
  assert.throws(() => checkKingMotion(bytes, report, 20, { ...counts, Body: 21 }, wrong))
  const stale = Buffer.concat([bytes, Buffer.alloc(1)])
  assert.throws(() => checkKingMotion(stale, { sha256: hash(stale) }, 20, counts, lock), /approval/)
})

test('character v2 rejects ambiguous layers, overrides and unsafe sources', () => {
  const data = JSON.parse(config)
  assert.equal(character(config, 'queen').label, 'Hậu')
  for (const patch of [
    { schemaVersion: 1 }, { source: '../rest.blend' }, { extra: 1 },
    { extensions: { ...data.extensions, root: 'stale' } },
    { collections: { COL_Body: ['Body', 'Body'] } }, { collections: {} }
  ]) assert.throws(() => character(JSON.stringify({ ...data, ...patch }), 'queen'))
})

test('GLB comparison verifies the reference, logical data and tolerances', () => {
  const expected = hash(model)
  const { doc } = unpack(model)
  const id = doc.meshes[0].primitives[0].attributes.NORMAL
  const normal = doc.bufferViews[doc.accessors[id].bufferView]
  const offset = 28 + model.readUInt32LE(12) + (normal.byteOffset ?? 0)
  const candidate = Buffer.from(model)
  candidate.writeFloatLE(candidate.readFloatLE(offset) + 0.0000004, offset)
  assert.ok(compareGLB(candidate, model, expected).NORMAL > 0)
  assert.throws(() => compareGLB(candidate, model, 'untrusted'), /Untrusted/)
  candidate.writeFloatLE(1.5, offset)
  assert.throws(() => compareGLB(candidate, model, expected), /NORMAL/)
  candidate.writeFloatLE(NaN, offset)
  assert.throws(() => compareGLB(candidate, model, expected), /NORMAL/)
  const changed = Buffer.from(model)
  const start = changed.indexOf('QueenRoot')
  assert.ok(start > 0)
  changed.write('OtherRoot', start)
  assert.throws(() => compareGLB(changed, model, expected), /nodes/)
  const image = doc.bufferViews[doc.images[0].bufferView]
  const damaged = Buffer.from(model)
  damaged[28 + model.readUInt32LE(12) + image.byteOffset] ^= 1
  assert.throws(() => compareGLB(damaged, model, expected), /bufferView/)
  assert.throws(() => compareGLB(model.subarray(0, -4), model, expected))
})
