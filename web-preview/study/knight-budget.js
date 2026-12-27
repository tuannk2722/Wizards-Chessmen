import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { batch, budgets } from './runtime-board.js'
import { queenMaterials } from './queen-m2.js'

const params = new URLSearchParams(location.search)
const board = params.has('board')
const [scale, size] = budgets[params.get('quality') || 'mid']
const start = performance.now(),
  loadInfo = {}
async function asset(name) {
  const before = performance.now()
  const r = await fetch(name + '.glb')
  if (!r.ok) throw Error(name + ' ' + r.status)
  const bytes = await r.arrayBuffer(),
    received = performance.now()
  const model = await new GLTFLoader().parseAsync(bytes, '')
  loadInfo[name] = {
    bytes: bytes.byteLength,
    fetchMs: received - before,
    parseMs: performance.now() - received
  }
  return model
}
// Freeze a single K01 pose including tangent directions, UVs and handedness.
function restGeometry(model) {
  const mixer = new T.AnimationMixer(model.scene)
  mixer.clipAction(model.animations[0]).play()
  mixer.setTime(0)
  model.scene.updateMatrixWorld(true)
  const parts = []
  const v = new T.Vector4()
  model.scene.traverse((m) => {
    if (!m.isSkinnedMesh) return
    const g = new T.BufferGeometry()
    g.setIndex(m.geometry.index)
    g.setAttribute('uv', m.geometry.attributes.uv)
    for (const name of ['position', 'normal', 'tangent']) {
      const a = m.geometry.attributes[name].clone()
      for (let i = 0; i < a.count; i++) {
        v.set(a.getX(i), a.getY(i), a.getZ(i), name === 'position' ? 1 : 0)
        m.applyBoneTransform(i, v).applyMatrix4(m.matrixWorld)
        if (name !== 'position') v.normalize()
        a.setXYZ(i, v.x, v.y, v.z)
      }
      g.setAttribute(name, a)
    }
    parts.push(g)
  })
  mixer.stopAllAction()
  return mergeGeometries(parts)
}

async function main() {
  const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas') })
  renderer.setSize(1280 * scale, 720 * scale)
  renderer.shadowMap.enabled = !!size
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color(0x19292e)
  const h = board ? 0.346 : 0.098,
    w = (h * 16) / 9
  const cam = new T.OrthographicCamera(-w, w, h, -h, 0.001, 3)
  cam.position.set(0.28, board ? 0.89 : 0.32, 0.61)
  cam.lookAt(0, board ? 0.025 : 0.045, 0)
  const key = new T.DirectionalLight(0xfff1de, 2.24)
  key.position.set(-0.42, 0.72, 0.46)
  key.castShadow = !!size
  key.shadow.mapSize.set(size, size)
  const d = board ? 0.37 : 0.15
  key.shadow.camera = new T.OrthographicCamera(-d, d, d, -d, 0.1, 2)
  key.shadow.normalBias = 0.00017
  key.shadow.bias = -0.00018
  key.shadow.intensity = 0.68
  const rim = new T.DirectionalLight(0xffdebb, 1.55)
  rim.position.set(0.3, 0.12, -0.4)
  scene.add(key, rim, new T.HemisphereLight(0xf2faff, 0xc9aaa2, 1.47))
  const [q, k, chair, stand] = await Promise.all([
    asset('queen'), asset('knight'), asset('throne'), fetch('StandUp.json.gz')
  ])
  if (!stand.ok) throw Error('StandUp ' + stand.status)
  q.scene.getObjectByName('ThroneRoot').add(chair.scene.getObjectByName('ThroneMesh'))
  const json = await new Response(stand.body.pipeThrough(new DecompressionStream('gzip'))).json()
  q.animations = [T.AnimationClip.parse(json)]
  const faction = await queenMaterials(q)
  const neutral = new T.MeshStandardMaterial({ roughness: 0.72 })
  const light = 0xe9d2ac,
    dark = 0x9e3440
  const place = (obj, x, z, rotate = false) => {
    obj.position.set(x, 0, z)
    obj.rotation.y = rotate ? Math.PI : 0
    obj.traverse((m) => {
      if (!m.isMesh) return
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
    })
    scene.add(obj)
  }
  const red = await k.parser.getDependency('material', 1)
  const ivory = await k.parser.getDependency('material', 0)
  faction('Ivory')
  if (board) {
    const resting = [],
      tiles = [],
      others = {}
    const row = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook']
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = (i - 3.5) * 0.06,
          z = (j - 3.5) * 0.06
        tiles.push([x, z, 0, (i + j) % 2 ? 0x74503b : 0xdfc398, -0.004])
        if (j > 1 && j < 6) continue
        const type = j === 1 || j === 6 ? 'pawn' : row[i]
        if (type === 'knight') {
          if (i === 1 && j === 7) continue
          if (!params.has('rigs')) {
            resting.push([x, z, j ? Math.PI : 0, j ? ivory.color : red.color])
            continue
          }
          const idle = clone(k.scene)
          if (!j)
            idle.traverse((m) => {
              if (m.isMesh) m.material = red
            })
          place(idle, x, z, !!j)
        } else if (type === 'queen') {
          if (!j) continue
          const idle = clone(q.scene)
          const mixer = new T.AnimationMixer(idle)
          mixer.clipAction(q.animations[0]).play()
          mixer.setTime(0)
          place(idle, x, z, true)
        } else {
          ;(others[type] ??= []).push([x, z, j > 1 ? Math.PI : 0, j > 1 ? light : dark])
        }
      }
    if (resting.length) batch(scene, restGeometry(k), ivory, resting)
    batch(scene, new T.BoxGeometry(0.0598, 0.008, 0.0598), neutral, tiles, false)
    for (const [type, spots] of Object.entries(others)) {
      const geo = (await asset(type)).scene.children[0].geometry
      batch(scene, geo, neutral, spots)
    }
  } else
    batch(
      scene,
      new T.CylinderGeometry(0.126, 0.126, 0.005, 80),
      neutral,
      [[0, 0, 0, 0x304144, -0.0026]],
      false
    )
  faction('Crimson')
  place(q.scene, board ? -0.03 : -0.04, board ? -0.21 : -0.015)
  place(k.scene, board ? -0.15 : 0.04, board ? 0.21 : 0.015, true)
  const mixers = [q, k].map((g, i) => {
    const mixer = new T.AnimationMixer(g.scene)
    const clip = g.animations[i]
    const action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1)
    action.clampWhenFinished = true
    return (u) => {
      action.reset().play()
      mixer.setTime(u * clip.duration)
    }
  })
  function draw(f) {
    for (const set of mixers) set(f / 196)
    renderer.render(scene, cam)
  }
  draw(0)
  window.lab = { renderer, draw, last: 196, loadInfo, readyMs: performance.now() - start, fx: false }
}
main().catch((e) => {
  document.body.dataset.error = e.message
  console.error(e)
})
