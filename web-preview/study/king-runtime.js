import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { batch, boardRenderer, budgets, freeze } from './runtime-board.js'

const $ = (id) => document.getElementById(id)
const params = new URLSearchParams(location.search)
for (const input of document.querySelectorAll('select')) {
  if ([...input.options].some((o) => o.value === params.get(input.id))) input.value = params.get(input.id)
  input.onchange = () => {
    params.set(input.id, input.value)
    location.search = params
  }
}
const mode = $('mode').value,
  quality = $('quality').value
const board = ['board', 'idle', 'rest', 'switch'].includes(mode)
const pair = board || mode === 'pair'
const low = quality === 'low',
  idle = mode === 'idle' || mode === 'rest'
const close = $('camera').value === 'near'
const ivory = 0xf5d9a9,
  red = 0xab3940
const loadInfo = {}
async function asset(name) {
  const start = performance.now()
  const bytes = Uint8Array.fromBase64($(name).textContent)
  const decoded = performance.now()
  const model = await new GLTFLoader().parseAsync(bytes.buffer, '')
  loadInfo[name] = { bytes: bytes.length, decodeMs: decoded - start, parseMs: performance.now() - decoded }
  return model
}

async function main() {
  const start = performance.now()
  const [scale, size] = budgets[quality]
  const renderer = new T.WebGLRenderer({ canvas: $('stage') })
  renderer.info.autoReset = false
  renderer.shadowMap.enabled = !low
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  scene.background = new T.Color(0x172b30)
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 4)
  const orbit = new OrbitControls(camera, renderer.domElement)
  const light = new T.DirectionalLight(0xfff1de, 2.24)
  light.position.set(-0.42, 0.72, 0.46)
  light.castShadow = !low
  light.shadow.mapSize.set(size, size)
  const span = board ? 0.37 : 0.15
  light.shadow.camera = new T.OrthographicCamera(-span, span, span, -span, 0.1, 2)
  light.shadow.normalBias = 0.00017
  light.shadow.bias = -0.00018
  light.shadow.intensity = 0.68
  const rim = new T.DirectionalLight(0xffdebb, 1.55)
  rim.position.set(0.3, 0.12, -0.4)
  scene.add(light, rim, new T.HemisphereLight(0xf2faff, 0xc9aaa2, 1.47))
  const proxies = board ? ['pawn', 'rook', 'bishop', 'knight'] : []
  const [king, queen, ...pieces] = await Promise.all([
    asset('king'),
    pair && asset('queen'),
    ...proxies.map(asset),
  ])
  const surface = new T.MeshStandardMaterial({ roughness: 0.56 })
  const actors = [],
    feet = []
  function actor(source, isKing, x, z, other = false) {
    const model = other ? clone(source.scene) : source.scene
    // The holder keeps board placement outside the animated glTF hierarchy.
    const holder = new T.Group()
    holder.add(model)
    holder.position.set(x, 0, z)
    if (other) holder.rotation.y = Math.PI
    scene.add(holder)
    feet.push([x, z])
    let skins = 0
    model.traverse((o) => {
      if (!o.isMesh) return
      if (o.isSkinnedMesh) skins++
      o.visible =
        o.isSkinnedMesh ||
        (mode === 'seat' && o.name === 'KingThroneMesh') ||
        (mode === 'grip' && ['ScabbardMesh', 'SwordMesh'].includes(o.name))
      o.material = o.material.clone()
      o.material.color.set(!o.isSkinnedMesh ? 0xc99d58 : other ? red : ivory)
      o.material.roughness = 0.69
      if (o.material.normalMap) o.material.normalScale.setScalar(0.66)
      o.castShadow = o.receiveShadow = true
      // A skinned mesh's initial bounds do not cover all animated poses.
      if (o.isSkinnedMesh) o.frustumCulled = false
    })
    if (skins !== (isKing ? 9 : 8)) throw Error('Thiếu lớp nhân vật')
    const mixer = new T.AnimationMixer(model)
    const action = mixer.clipAction(source.animations[0])
    action.clampWhenFinished = true
    action.setLoop(T.LoopOnce, 1).play()
    actors.push({ mixer, action, isKing, other })
  }
  const z = board ? -0.09 : 0
  if (board) {
    const tiles = [],
      groups = {}
    const ranks = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook']
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 0.06,
          y = (j - 3.5) * 0.06
        tiles.push([x, y, 0, (i + j) % 2 ? 0x74503b : 0xdfc398, -0.004])
        if (j > 1 && j < 6) continue
        const type = j === 1 || j === 6 ? 'pawn' : ranks[i]
        if (type === 'king' || type === 'queen') {
          if (!j) continue
          const source = type === 'king' ? king : queen
          if (mode === 'idle') {
            actor(source, type === 'king', x, y, true)
            continue
          }
          // Freeze only the skin, never merge the hidden props into the figure.
          const rest = clone(source.scene)
          const props = []
          rest.traverse((o) => {
            if (o.isMesh && !o.isSkinnedMesh) props.push(o)
          })
          for (const p of props) p.removeFromParent()
          const m = new T.AnimationMixer(rest)
          m.clipAction(source.animations[0]).play()
          m.setTime(0)
          batch(scene, freeze(rest), surface, [[x, y, Math.PI, red]])
        } else (groups[type] ??= []).push([x, y, j < 2 ? 0 : Math.PI, j < 2 ? ivory : red])
        feet.push([x, y])
      }
    proxies.forEach((name, i) => batch(scene, pieces[i].scene.children[0].geometry, surface, groups[name]))
    batch(scene, new T.BoxGeometry(0.0598, 0.008, 0.0598), surface, tiles, false)
    batch(scene, new T.BoxGeometry(0.507, 0.017, 0.507), surface, [[0, 0, 0, 0x472611, -0.0165]], false)
  } else {
    batch(
      scene,
      new T.CylinderGeometry(0.115, 0.117, 0.005, 80),
      surface,
      [[0, 0, 0, 0x304144, -0.0026]],
      false,
    )
  }
  actor(king, true, pair ? 0.03 : 0, z)
  if (pair) actor(queen, false, -0.03, z)
  if (feet.length !== (board ? 32 : pair ? 2 : 1)) throw Error('Sai số quân')
  const pad = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 p;void main(){gl_FragColor=vec4(.04,.018,.01,.64*(1.-smoothstep(.04,.5,length(p))));}',
  })
  batch(
    scene,
    new T.PlaneGeometry(0.064, 0.061).rotateX(-Math.PI / 2),
    pad,
    feet.map(([x, y]) => [x, y, 0, 0xffffff, 0.00006]),
    false,
  )
  const output = boardRenderer(renderer, scene, camera, $('fx').value === '1')
  let viewChanged = true
  orbit.addEventListener('change', () => { viewChanged = true })
  function resize() {
    viewChanged = true
    const w = Math.round(innerWidth * scale),
      h = Math.round(innerHeight * scale)
    const half = close ? Math.max(0.082, ((pair ? 0.092 : 0.054) * h) / w) : Math.max(0.35, (0.38 * h) / w)
    Object.assign(camera, { left: (-half * w) / h, right: (half * w) / h, top: half, bottom: -half })
    camera.updateProjectionMatrix()
    output.resize(w, h)
  }
  resize()
  window.onresize = resize
  orbit.target.set(0, close ? 0.052 : 0.02, close ? (mode === 'seat' ? 0.018 : z) : 0)
  camera.position.set(close ? 0.12 : 0.2, close ? (board ? 0.36 : 0.175) : 0.78, 0.62)
  orbit.update()
  const last = idle ? 180 : mode === 'seat' ? 196 : mode === 'grip' ? 120 : mode === 'switch' ? 324 : 150
  let drawnFrame
  function pose(f) {
    for (const { mixer, action, isKing, other } of actors) {
      let frame
      if (mode === 'seat') frame = 437 + f
      else if (mode === 'grip') frame = 935 + f
      else if (idle || (mode === 'switch' && f % 162 < 90)) {
        const u = ((idle ? f : f % 162) + (other ? 45 : 0)) % 90
        // Small oscillation at the bottom of the Queen's approved arm arc.
        frame = isKing ? u : 7 + 6 * Math.sin((Math.PI * u) / 90) ** 2
      } else {
        const u = mode === 'switch' ? ((f % 162) - 90) / 72 : f / 150
        frame = isKing ? 152 + 72 * u : 72 + 78 * u
      }
      // LoopOnce clamps at the final sample. Re-enable the next seek, including a second pass.
      action.paused = false
      mixer.setTime(frame / 30)
    }
  }
  function draw(f) {
    if (f !== drawnFrame) {
      pose(f)
      // Light and board are fixed. Camera changes reuse the previous shadow map.
      renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled
      drawnFrame = f
    }
    viewChanged = false
    renderer.info.reset()
    output.draw()
  }
  draw(0)
  $('load').hidden = true
  window.lab = {
    renderer,
    draw,
    last,
    loadInfo,
    readyMs: performance.now() - start,
    fx: output.fx,
    count: feet.length,
    rigs: actors.length,
    poses: () => actors.map(({ mixer }) => {
      const pose = []
      mixer.getRoot().traverse((o) => {
        if (o.isBone) pose.push(...o.quaternion.toArray())
      })
      return pose
    }),
  }
  if (params.has('test')) return
  let playing = true,
    previous = performance.now(),
    f = 0
  $('play').onclick = () => {
    playing = !playing
    $('play').textContent = playing ? 'Dừng' : 'Phát'
  }
  function tick(now) {
    if (playing) f = (f + Math.min(100, now - previous) * 0.03) % last
    previous = now
    if (playing || viewChanged) {
      draw(f)
      const text = feet.length + ' quân · ' + actors.length + ' rig · ' + renderer.info.render.calls + ' lượt vẽ'
      if ($('status').textContent !== text) $('status').textContent = text
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
main().catch((e) => {
  $('load').textContent = 'Không mở được bản thử · ' + e.message + ' '
  const a = document.createElement('a')
  a.href = location.href
  a.textContent = 'Tải lại'
  $('load').append(a)
})
