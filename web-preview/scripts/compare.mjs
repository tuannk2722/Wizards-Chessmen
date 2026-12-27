// QA only. Keep the approved GLBs intact, including the archived Rig 05.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import validator from 'gltf-validator'
import { build } from 'vite'
import { hash } from './contract.mjs'
import { checkQueenAnimation, samples } from '../tests/samples.mjs'

const web = new URL('../', import.meta.url)
const root = new URL('../', web)
const dst = new URL('artifacts/stage5/compare/', root)
const read = path => readFile(new URL(path, root))
const json = async path => JSON.parse(await read(path))
const cheek = process.argv.includes('--cheek')
const clips = { Palm_L: [0, 180], Palm_R: [181, 361], Lewis_L: [362, 542], Lewis_R: [543, 723] }
const runtime = await json('assets/characters/queen/runtime-3b5.json')
const studies = await json('assets/characters/queen/studies.json')
const old = (await json('assets/sources/queen.json')).rig05
const king = await json('assets/characters/king/runtime-4d.json')
const inventory = {}
await mkdir(dst, { recursive: true })
assert.equal(hash(await read('assets/originals/rig05/queen.blend')), old['queen.blend'])
assert.equal(hash(await read('validation/latest/queen-runtime/normal.png')), runtime.sha256['normal.png'])

async function audit(id, path, expected, fps, first, publish = false) {
  const bytes = await read(path)
  const sha = hash(bytes)
  if (expected) assert.equal(sha, expected, path)
  else assert.ok(cheek && id.endsWith('-cheek'), 'Missing lock for ' + path)
  const { issues } = await validator.validateBytes(bytes, { maxIssues: 15 })
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages))
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  const { accessors, animations, nodes, meshes, bufferViews } = doc
  assert.equal(animations.length, 1)
  const a = animations[0]
  const joints = doc.skins[0].joints.length
  if (id === 'rig05' || id === 'king') assert.equal(joints, id === 'king' ? 63 : 20)
  else checkQueenAnimation(doc, id.split('-')[0], runtime.triangles)
  const duration = Math.max(...a.samplers.map(s => accessors[s.input].max[0]))
  const last = first + Math.round(duration * fps)
  const size = indices => [...new Set(indices)].reduce((total, i) => total + bufferViews[i].byteLength, 0)
  function accessorViews(i) {
    const { bufferView, sparse } = accessors[i]
    const views = bufferView == null ? [] : [bufferView]
    if (sparse) views.push(sparse.indices.bufferView, sparse.values.bufferView)
    return views
  }
  const primitives = meshes.flatMap(m => m.primitives)
  const targets = primitives.flatMap(p => p.targets ?? [])
  const triangles = n => meshes[n.mesh].primitives.reduce((t, p) => t + accessors[p.indices].count / 3, 0)
  const counts = nodes.filter(n => n.mesh != null)
  inventory[id] = {
    path, sha, locked: !!expected && id !== 'Master-seat', fps, first, last, duration, joints,
    body: counts.filter(n => n.skin != null).reduce((t, n) => t + triangles(n), 0),
    props: counts.filter(n => n.skin == null).reduce((t, n) => t + triangles(n), 0),
    channels: a.channels.length, targets: targets.length, bytes: bytes.length,
    textures: size((doc.images ?? []).map(i => i.bufferView)),
    morph: size(targets.flatMap(t => Object.values(t)).flatMap(accessorViews)),
    motion: size(a.samplers.flatMap(s => [s.input, s.output]).map(i => accessors[i].bufferView)),
  }
  console.log(id, last, bytes.length, sha.slice(0, 10))
  if (publish) {
    const body = 'window.receiveModel(' + JSON.stringify(id) + ',"' + bytes.toString('base64') + '")'
    await writeFile(new URL(sha + '.js', dst), body)
  }
  return samples(bytes, doc)
}

await audit('rig05', 'assets/originals/rig05/queen.glb', old['queen.glb'], 24, 1, true)
for (const study of ['gait', 'lift', 'grip', ...(cheek ? ['cheek'] : [])]) {
  let tracks
  for (const level of ['20', 'Master']) {
    const id = level + '-' + study
    const path = study === 'cheek' ? 'artifacts/stage5/cheek/' + level + '.glb'
      : 'validation/latest/queen-' + study + '/' + id + '.glb'
    const actual = await audit(id, path, studies[id + '.glb'], 30, 0, study !== 'grip')
    if (study === 'cheek') {
      const report = await json('artifacts/stage5/cheek/' + level + '.json')
      assert.equal(inventory[id].sha, report.sha)
      assert.equal(hash(await read('assets/characters/queen/model.blend')), report.source)
      assert.equal(hash(await read('assets/props/throne/model.blend')), report.throne)
      assert.equal(hash(await read('artifacts/stage5/cheek/' + level + '.blend')), report.blend)
      assert.equal(inventory[id].last + 1, report.frames.length)
      assert.equal(report.fps, 30)
      assert.deepEqual(report.clips, clips, 'Unexpected 5C timeline for ' + level)
      assert.equal(report.frames.length, clips.Lewis_R[1] + 1)
      inventory[id].clips = report.clips
    }
    if (tracks) assert.deepEqual(actual, tracks, 'Mismatched Master/20k tracks for ' + study)
    tracks = actual
  }
}
for (const id of ['20-motion', '20-arm', '20-seat']) {
  const name = id + '.glb'
  await audit(id, 'validation/latest/queen-runtime/' + name, runtime.sha256[name], 30, 0, cheek && id === '20-seat')
}
if (cheek) {
  const posture = await json('validation/latest/queen-posture/export.json')
  assert.equal(posture.geometry, runtime.geometry)
  await audit('Master-seat', 'validation/latest/queen-posture/motion.glb', posture.glb, 30, 0, true)
}
await audit('king', 'validation/latest/king-4d/20/motion.glb', king.sha256['motion.glb'], 30, 0)
const bundle = await build({
  root: fileURLToPath(web), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/compare.js', formats: ['iife'], name: 'Compare' } },
})
const page = (await read('web-preview/study/compare.html')).toString()
  .replace('<!-- join -->', existsSync(new URL('../join/index.html', dst))
    ? '<a href="../join/index.html">5D · Hậu và Vua ↗</a>' : '')
  .replace('<!-- data -->', JSON.stringify(inventory))
  .replace('<!-- viewer -->', () => bundle[0].output[0].code.replaceAll('</script', '<\\/script'))
await writeFile(new URL('inventory.json', dst), JSON.stringify(inventory, null, 2))
await writeFile(new URL('index.html', dst), page)
