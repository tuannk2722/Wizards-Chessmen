import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { checkManifest, checkModel, hash } from '../scripts/contract.mjs'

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
