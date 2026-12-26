// Compare rig-space motion with the supplied track independently of Blender's importer.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { AnimationMixer, MeshBasicMaterial, LoopOnce, Quaternion, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { hash } from '../scripts/glb.mjs'

const [take, horse] = process.argv.slice(2)
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const dir = new URL('../../artifacts/knight-motion/' + take + '/', import.meta.url)
const read = async (path) => JSON.parse(await readFile(new URL(path, dir)))
const meta = await read('preview.json')
async function open(path, sha) {
  const bytes = await readFile(path)
  assert.equal(hash(bytes), sha)
  const { scene, animations } = await new GLTFLoader()
    .register(() => ({
      name: 'GeometryOnly',
      loadMaterial: async () => new MeshBasicMaterial()
    }))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
  const mixer = new AnimationMixer(scene)
  const node = (name) => scene.getObjectByName(name)
  const point = (name) => node(name).getWorldPosition(new Vector3())
  const rotation = (name) => node(name).getWorldQuaternion(new Quaternion())
  function action(name) {
    mixer.stopAllAction()
    const a = mixer.clipAction(animations.find((c) => c.name === name)).setLoop(LoopOnce, 1)
    a.clampWhenFinished = true
    a.reset().play()
    return (f) => {
      a.time = f / 30
      a.paused = true
      mixer.update(0)
      scene.updateMatrixWorld(true)
    }
  }
  return { point, rotation, action }
}
const a = await open(horse, meta.horseSha256)
const b = await open(new URL('knight.glb', dir), meta.glbSha256)
const reference = a.rotation('head').invert()
const neutral = b.rotation('HorseHead').invert()
const axis = () => a.point('spine_4').sub(a.point('hips')).normalize()
const rest = axis()
const body = b.rotation('HorseBody').invert()
const checks = {}
for (const level of ['master', 'preview', 'glb']) checks[level] = await read(level + 'check/report.json')
const beats = {
  K02_Rear: [17, 31, 51, 66, 74],
  K03_Fence_Jump: [14, 21, 22, 29, 35, 38, 43, 52, 57],
  K04_Kick: [0, 15, 16, 27, 32, 45, 54, 60, 66, 74, 84, 91],
  K05_Rear: [17, 31, 47, 48, 53, 57, 66, 74]
}
// Approved anticipation, loaded pose and release in frames at 30 Hz.
const brace = {
  K02_Rear: [17, 31, 74],
  K03_Fence_Jump: [14, 21, 57],
  K04_Kick: [16, 60, 91],
  K05_Rear: [17, 53, 74]
}
function performanceAt(frame, pose) {
  pose(frame)
  const side = new Vector3(1, 0, 0).applyQuaternion(b.rotation('KnightRoot'))
  const forward = side.cross(new Vector3(0, 1, 0)).normalize()
  const trunk = b.point('Neck').sub(b.point('Spine'))
  const relative = (name) => b.point(name).sub(b.point('KnightRoot')).dot(forward) * 1000
  return {
    heading: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
    rider: (Math.atan2(trunk.dot(forward), trunk.y) * 180) / Math.PI,
    elbows: b.point('Forearm_L').distanceTo(b.point('Forearm_R')) * 1000,
    wrists: b.point('Hand_L').distanceTo(b.point('Hand_R')) * 1000,
    arms: ['L', 'R'].map((s) => b.point('Forearm_' + s).distanceTo(b.point('Spine')) * 1000),
    fore: ['L', 'R'].map((s) => relative('HoofFore_' + s)),
    hind: ['L', 'R'].map((s) => relative('HoofHind_' + s))
  }
}
const result = {}
for (const [clip, [name, first, last]] of Object.entries(meta.clips)) {
  const offset = name === 'Kick' ? meta.turn : 0
  const sample = a.action(name),
    pose = b.action(clip)
  const stats = (result[clip] = { frames: last - first + 1, headDegrees: 0, bodyDegrees: 0, positionMm: {} })
  if (beats[clip]) {
    const p = Object.fromEntries(beats[clip].map((t) => [t, performanceAt(t, pose)]))
    stats.beats = p
    const [early, hold, release] = brace[clip].map((t) => p[t])
    assert.ok(early.rider > 8 && early.elbows < 23, clip + ' anticipation')
    assert.ok(hold.elbows < 21 && hold.wrists < 27 && hold.arms.every((x) => x < 11.5), clip + ' brace')
    assert.ok(release.elbows > 25 && release.wrists > 28, clip + ' release')
    if (name === 'Rear') assert.ok(p[31].rider > -12 && p[31].rider < -10)
    if (name === 'Fence_Jump') assert.ok(p[21].rider > 0 && p[35].elbows < 21)
    if (name === 'Kick') assert.ok(p[60].rider > 13 && p[74].elbows < 21)
    if (name === 'Rear') assert.ok(p[66].rider > 0 && p[66].rider > p[beats[clip][0]].rider)
    if (name === 'Fence_Jump') assert.ok(p[43].rider > p[38].rider && p[43].rider > p[52].rider)
    if (name === 'Kick') {
      assert.ok(p[15].heading < 0 && p[45].heading < p[27].heading)
      assert.ok(Math.abs(Math.abs(p[54].heading) - 180) < 0.01)
      assert.ok(p[74].rider > p[66].rider && p[74].rider > p[84].rider)
      assert.ok(p[74].hind.every((v, i) => v < p[66].hind[i] && v < p[84].hind[i]))
    }
    if (clip === 'K05_Rear') {
      assert.ok(p[53].fore.every((v, i) => v > p[47].fore[i] && v > p[57].fore[i]))
    }
  }
  for (let f = first; f <= last; f++) {
    sample(f)
    pose(f - first + offset)
    // Remove only the added heading. The jump's root translation does not affect rotations.
    const root = b.rotation('KnightRoot').invert()
    const head = b.rotation('HorseHead').multiply(neutral).premultiply(root)
    const chest = b.rotation('HorseBody').multiply(body).premultiply(root)
    const pitch = new Quaternion().setFromUnitVectors(rest, axis())
    stats.headDegrees = Math.max(
      stats.headDegrees,
      (head.angleTo(a.rotation('head').multiply(reference)) * 180) / Math.PI
    )
    stats.bodyDegrees = Math.max(stats.bodyDegrees, (chest.angleTo(pitch) * 180) / Math.PI)
  }
  for (const [level, report] of Object.entries(checks)) {
    const frames = Object.entries(report[clip])
    assert.equal(frames.length, 4)
    let max = 0
    for (const [f, s] of frames) {
      assert.deepEqual([...s.extra, ...s.lost], [])
      assert.equal(Object.keys(s.bones).length, 42)
      pose(Number(f))
      for (const [joint, [x, y, z]] of Object.entries(s.bones)) {
        max = Math.max(
          max,
          b
            .point(joint)
            .multiplyScalar(1000)
            .distanceTo(new Vector3(x, z, -y))
        )
      }
    }
    stats.positionMm[level] = max
  }
}
console.log(result)
await writeFile(new URL('transfer.json', dir), JSON.stringify(result, null, 2), { flag: 'wx' })
