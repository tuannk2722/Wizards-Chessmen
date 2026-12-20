import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'
import { setup, budgets } from './runtime-board.js'

const $ = (id) => document.getElementById(id)
const params = new URLSearchParams(location.search)
for (const id of ['mode', 'lod', 'quality']) {
  const input = $(id)
  if (params.has(id)) input.value = params.get(id)
  input.onchange = () => {
    params.set(id, input.value)
    location.search = params
  }
}
const mode = $('mode').value,
  lod = $('lod').value,
  quality = $('quality').value
const board = mode === 'board',
  pair = mode === 'pair',
  clip = board || pair ? 'seat' : mode
const loadInfo = {}
async function asset(name) {
  const start = performance.now(),
    res = await fetch('/' + name + '.glb')
  if (!res.ok) throw Error(name + ' · HTTP ' + res.status)
  const data = await res.arrayBuffer(),
    received = performance.now()
  const gltf = await new GLTFLoader().parseAsync(data, '')
  loadInfo[name] = {
    bytes: data.byteLength,
    fetchMs: received - start,
    parseMs: performance.now() - received,
  }
  return gltf
}

async function main() {
  const start = performance.now()
  const [scale, size] = budgets[quality]
  const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: false })
  renderer.info.autoReset = false
  renderer.shadowMap.enabled = !!size
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 4)
  scene.background = new T.Color(0x19292e)
  const orbit = new OrbitControls(camera, renderer.domElement)
  const key = new T.DirectionalLight(0xfff1de, 2.24)
  const rim = new T.DirectionalLight(0xffdebb, 1.55)
  rim.position.set(0.3, 0.12, -0.4)
  const extent = board ? 0.37 : pair ? 0.14 : 0.09
  key.castShadow = !!size
  key.shadow.mapSize.set(size, size)
  key.shadow.camera = new T.OrthographicCamera(-extent, extent, extent, -extent, 0.1, 2)
  key.shadow.normalBias = 0.00017
  key.shadow.bias = -0.00018
  key.shadow.intensity = 0.68
  key.position.set(-0.42, 0.72, 0.46)
  scene.add(key, rim, new T.HemisphereLight(0xf2faff, 0xc9aaa2, 1.47))
  const proxies = board ? ['pawn', 'bishop', 'king', 'rook', 'knight'] : pair ? ['knight'] : []
  const [model, ...others] = await Promise.all([lod + '-' + clip, ...proxies].map(asset))
  const root = model.scene
  const mixer = new T.AnimationMixer(root)
  const action = mixer.clipAction(model.animations[0])
  action.setLoop(T.LoopOnce, 1)
  action.clampWhenFinished = true
  action.play()
  const meshes = [],
    maps = new Map()
  root.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true
    o.frustumCulled = false
    o.material.color.set(o.isSkinnedMesh ? 0xf6dbac : 0xbf934e)
    o.material.roughness = 0.69
    if (!o.isSkinnedMesh) return
    meshes.push(o)
    if (o.material.normalMap) {
      maps.set(o.material, o.material.normalMap)
      o.material.normalScale.setScalar(0.66)
    }
  })
  if (meshes.length !== 8) throw Error('Thiếu lớp Hậu')
  mixer.setTime(0)
  scene.add(root)
  const stage = setup(
    scene,
    mode,
    quality,
    root,
    Object.fromEntries(others.map(({ scene }, i) => [proxies[i], scene.children[0].geometry])),
  )
  let composer, fxaa
  if (params.get('fx') === '1' || (!params.has('fx') && quality === 'high')) {
    composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new OutputPass())
    fxaa = new ShaderPass(FXAAShader)
    composer.addPass(fxaa)
  }
  function resize() {
    const w = Math.round(innerWidth * scale),
      h = Math.round(innerHeight * scale)
    const half = Math.max(
      board ? 0.353 : pair ? 0.105 : 0.074,
      (board ? 0.37 : pair ? 0.112 : 0.065) * w ** -1 * h,
    )
    Object.assign(camera, { left: (-half * w) / h, right: (half * w) / h, top: half, bottom: -half })
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    composer?.setSize(w, h)
    fxaa?.uniforms.resolution.value.set(1 / w, 1 / h)
  }
  resize()
  window.onresize = resize
  const last = Math.round(model.animations[0].duration * 30)
  $('frame').max = last
  function view(angle = board ? 24 : pair ? 38 : 0, zoom = 1, body = true) {
    const a = T.MathUtils.degToRad(angle)
    orbit.target.set(0, board ? 0.022 : 0.047, clip === 'seat' && !board ? 0.011 : 0)
    camera.position.set(0.62 * Math.sin(a), board ? 0.68 : pair ? 0.31 : 0.11, 0.62 * Math.cos(a))
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    orbit.update()
    for (const m of meshes) m.visible = body || ['Body', 'Crown'].includes(m.name)
  }
  view()
  let f = 0,
    speed = 1,
    playing = !params.has('test'),
    dirty = true,
    lost = false
  const play = (on) => {
    playing = on
    dirty = true
    $('play').textContent = on ? 'Dừng' : 'Phát'
  }
  orbit.addEventListener('change', () => (dirty = true))
  $('play').onclick = () => play(!playing)
  $('slow').onclick = () => {
    speed = speed === 1 ? 0.25 : 1
    $('slow').textContent = speed + '×'
  }
  $('reset').onclick = () => {
    view()
    f = 0
    dirty = true
  }
  $('frame').oninput = () => {
    play(false)
    f = Number($('frame').value)
    dirty = true
  }
  $('light').onclick = () => {
    key.position.x *= -1
    dirty = true
  }
  $('cloth').onclick = () => {
    for (const m of meshes) if (!['Body', 'Crown'].includes(m.name)) m.visible = !m.visible
    dirty = true
  }
  $('map').textContent = 'Tắt pháp tuyến'
  $('map').hidden = !maps.size
  $('map').onclick = () => {
    for (const [mat, map] of maps) {
      mat.normalMap = mat.normalMap ? null : map
      mat.needsUpdate = true
      $('map').textContent = mat.normalMap ? 'Tắt pháp tuyến' : 'Bật pháp tuyến'
    }
    dirty = true
  }
  function draw(frame, idle = false) {
    f = frame
    action.paused = false
    mixer.setTime(frame / 30)
    stage(frame, idle)
    renderer.info.reset()
    if (composer) composer.render()
    else renderer.render(scene, camera)
    dirty = false
  }
  let previous = performance.now(),
    stamp = 0
  function tick(now) {
    if (playing) f = (f + Math.min(100, now - previous) * 0.03 * speed) % (last + 1)
    previous = now
    if (!lost && (playing || dirty)) {
      draw(f, board && !playing && f === 0 && meshes.every((m) => m.visible))
      if (now - stamp > 100 || !playing) {
        $('frame').value = f
        $('status').value =
          'F ' + Math.floor(f) + ' / ' + last + ' · ' + renderer.info.render.calls + ' lượt vẽ'
        stamp = now
      }
    }
    if (!params.has('test')) requestAnimationFrame(tick)
  }
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    lost = true
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => location.reload())
  window.addEventListener('resize', () => (dirty = true))
  play(playing)
  draw(0)
  $('load').hidden = true
  window.lab = {
    root,
    renderer,
    draw,
    view,
    last,
    loadInfo,
    readyMs: performance.now() - start,
    meshes,
    fx: !!composer,
  }
  if (!params.has('test')) requestAnimationFrame(tick)
}
main().catch((e) => {
  console.error(e)
  $('load').textContent = 'Không mở được bản thử · ' + e.message + ' '
  const a = document.createElement('a')
  a.href = location.href
  a.textContent = 'Tải lại'
  $('load').append(a)
})
