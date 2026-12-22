import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const $ = id => document.getElementById(id)
const scene = new T.Scene()
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 3)
const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
const controls = new OrbitControls(camera, renderer.domElement)
scene.background = new T.Color(0x10262a)
const light = new T.DirectionalLight(0xffedd4, 2.4)
light.position.set(-0.35, 0.45, 0.55)
const rim = new T.DirectionalLight(0xacf0ff, 1.8)
rim.position.set(0.4, 0.18, -0.4)
scene.add(light, rim, new T.HemisphereLight(0xfff6ef, 0xc6afb3, 1.55))
scene.add(new T.GridHelper(1.2, 20, 0x628888, 0x2c4b50))
const orb = new T.Mesh(new T.SphereGeometry(0.0028, 24, 16), new T.MeshStandardMaterial({ color: 0xf99038, emissive: 0xb5380c, roughness: 0.29 }))
const cache = new Map()
const piece = new URLSearchParams(location.search).get('piece') === 'king' ? 'king' : 'queen'
$('piece').value = piece
$('piece').onchange = () => { location.search = '?piece=' + $('piece').value }
$('reset').onclick = () => location.reload()
const status = text => { $('status').value = text }
const seated = name => /^(Lewis|Palm)_/.test(name)
const title = { rise: 'Đứng lên', walk: 'Đi một ô', turn: 'Rẽ trái' }
let manifest, mixer, root, hand, current, previous, paused = false, busy = false, phase = 'loading'

async function get(file) {
  const response = await fetch(file)
  if (!response.ok) throw Error(file + ' · HTTP ' + response.status)
  const bytes = await response.arrayBuffer()
  const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex()
  if (sha !== manifest[file].sha256) throw Error('Sai dữ liệu ' + file)
  return bytes
}

async function clip(name) {
  if (!cache.has(name)) {
    const data = await get(piece + '-' + name + '.json.gz')
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
    const parsed = T.AnimationClip.parse(await new Response(stream).json())
    if (parsed.name !== name || !parsed.validate()) throw Error('Clip hỏng')
    for (const track of parsed.tracks) {
      const [node, property] = track.name.split('.')
      if (!mixer.getRoot().getObjectByName(node)?.[property]) throw Error('Thiếu kênh ' + track.name)
    }
    cache.set(name, parsed)
  }
  return cache.get(name).clone()
}

// Rebase only the incoming root. All other tracks stay in the original bone space.
function align(next) {
  const t = next.tracks.find(track => track.name === 'Root.position').values
  const q = next.tracks.find(track => track.name === 'Root.quaternion').values
  const origin = new T.Vector3().fromArray(t)
  const heading = root.quaternion.clone().multiply(new T.Quaternion().fromArray(q).invert()).normalize()
  const v = new T.Vector3(), rotation = new T.Quaternion()
  for (let i = 0; i < t.length; i += 3) v.fromArray(t, i).sub(origin).applyQuaternion(heading).add(root.position).toArray(t, i)
  for (let i = 0; i < q.length; i += 4) rotation.fromArray(q, i).premultiply(heading).toArray(q, i)
}

function refresh() {
  const ready = !busy && !previous
  for (const button of document.querySelectorAll('[data-clip]')) {
    button.disabled = !ready || phase !== (button.dataset.clip === 'rise' ? 'seat' : 'standing')
    button.setAttribute('aria-pressed', String(current?.getClip().name === button.dataset.clip && current.isRunning()))
  }
  $('cheek').hidden = piece !== 'queen'
  $('cheek').disabled = !ready || phase !== 'seat'
  $('prop').disabled = !hand
}

async function command({ confirmed, name }) {
  if (confirmed !== true || !hand) return false
  if (name === 'attach' || name === 'release') {
    if ((orb.parent === hand) === (name === 'attach')) return false
    if (name === 'release') release()
    else {
      hand.add(orb)
      orb.position.set(0, 0.005, 0)
      $('prop').textContent = 'Nhả quả cầu'
    }
    return true
  }
  if (busy || previous || !manifest?.[piece + '-' + name + '.json.gz']) return false
  const fromSeat = seated(name) || name === 'rise'
  if (phase !== (fromSeat ? 'seat' : 'standing')) return false
  busy = true
  refresh()
  try {
    const next = await clip(name)
    if (!fromSeat) align(next)
    previous = current
    current = mixer.clipAction(next)
    current.setLoop(T.LoopOnce, 1).play()
    current.clampWhenFinished = true
    if (previous) {
      current.crossFadeFrom(previous, 0.22, false)
    }
    phase = fromSeat ? 'playing' : 'standing'
    status(title[name] ?? $('cheek').querySelector('option[value="' + name + '"]').textContent)
    return true
  } catch (error) {
    status(error.message + ' · Chọn lại để thử')
    return false
  } finally {
    busy = false
    refresh()
  }
}

function release() {
  scene.attach(orb)
  orb.userData.speed = 0
  $('prop').textContent = 'Gắn quả cầu'
}

function tick(dt) {
  if (!mixer || paused) return
  if (orb.parent === scene && orb.position.y > 0.0028) {
    orb.userData.speed += 9.81 * dt
    orb.position.y = Math.max(0.0028, orb.position.y - orb.userData.speed * dt)
  }
  mixer.update(dt)
  if (previous && current.time >= 0.22) {
    previous.stop()
    mixer.uncacheClip(previous.getClip())
    previous = null
    refresh()
  }
  if (current && current.paused && current.time > 0 && !current.finished) {
    current.finished = true
    const name = current.getClip().name
    phase = seated(name) ? 'seat' : 'standing'
    status(phase === 'seat' ? 'Đang ngồi' : 'Đang đứng · Có thể đi hoặc rẽ')
    refresh()
  }
}

async function main() {
  refresh()
  manifest = await (await fetch('manifest.json')).json()
  const { scene: model } = await new GLTFLoader().parseAsync(await get(piece + '.glb'), '')
  model.traverse(o => {
    if (!o.isMesh) return
    o.frustumCulled = false
    o.material = o.material.clone()
    o.material.color.set(o.isSkinnedMesh ? 0xffdfad : 0x80aaa5)
    o.material.roughness = 0.66
    if (o.material.normalMap) {
      o.material.normalScale.setScalar(0.66)
      if (['Body', 'Skirt'].includes(o.name)) o.material.defines.USE_PACKED_NORMALMAP = 1
    }
  })
  scene.add(model)
  mixer = new T.AnimationMixer(model)
  root = model.getObjectByName('Root')
  hand = model.getObjectByName('Middle_03_R')
  const initial = await clip('rise')
  current = mixer.clipAction(initial).play()
  current.paused = true
  mixer.update(0)
  phase = 'seat'
  status('Đang ngồi')
  for (const button of document.querySelectorAll('[data-clip]'))
    button.onclick = () => command({ confirmed: true, name: button.dataset.clip })
  $('cheek').onchange = () => {
    const name = $('cheek').value
    $('cheek').value = ''
    if (name) command({ confirmed: true, name })
  }
  $('prop').onclick = () => command({ confirmed: true, name: orb.parent === hand ? 'release' : 'attach' })
  $('pause').onclick = () => {
    paused = !paused
    $('pause').textContent = paused ? 'Tiếp tục' : 'Tạm dừng'
  }
  camera.position.set(0.17, 0.145, 0.33)
  controls.target.set(0, 0.05, 0.035)
  controls.update()
  const resize = () => {
    const w = innerWidth, h = innerHeight, half = Math.max(0.097, 0.10 * h / w)
    renderer.setSize(w, h, false)
    Object.assign(camera, { top: half, bottom: -half, left: -half * w / h, right: half * w / h })
    camera.updateProjectionMatrix()
  }
  resize()
  window.onresize = resize
  refresh()
  window.lab = { command, model, hand, root, orb, tick, cache, state: () => ({ phase, name: current.getClip().name, fade: !!previous, time: current.time }) }
  const previousRoot = root.position.clone()
  const delta = new T.Vector3()
  let last = performance.now()
  renderer.setAnimationLoop(now => {
    tick(Math.min(0.1, Math.max(0, (now - last) / 1000)) * Number($('speed').value))
    last = now
    delta.subVectors(root.position, previousRoot)
    camera.position.add(delta)
    controls.target.add(delta)
    previousRoot.copy(root.position)
    renderer.render(scene, camera)
  })
}
main().catch(e => status(e.message + ' · Đặt lại để thử'))
