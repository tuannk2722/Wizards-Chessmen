import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const $ = id => document.getElementById(id)
const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setScissorTest(true)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap

// Match the lighting and scale of the approved Knight viewer.
const scene = new T.Scene()
const key = new T.DirectionalLight(0xffefdb, 2.35)
key.position.set(-.105, .18, .16)
key.target.position.y = .043
key.castShadow = true
key.shadow.mapSize.set(2048, 2048)
key.shadow.camera = new T.OrthographicCamera(-.125, .125, .125, -.125, .08, .36)
key.shadow.normalBias = .00008
key.shadow.bias = -.0002
key.shadow.intensity = .68
const rim = new T.DirectionalLight(0xffeacd, 1.8)
rim.position.set(3, 1, -3)
const under = new T.DirectionalLight(0xffe8cc, .65)
under.position.set(0, -4, 1)
scene.add(key, key.target, rim, under, new T.HemisphereLight(0xeaf7ff, 0xa1978b, 1.45))
const camera = new T.OrthographicCamera(-1, 1, 1, -1, .001, .8)
const orbit = new OrbitControls(camera, canvas)
const center = new T.Vector3()
const actorCache = new Map()
const layerNames = {
  Body: 'Cơ thể', Crown: 'Vương miện', Drape: 'Tà dài', Fold: 'Tà ngắn', Veil: 'Khăn', Skirt: 'Váy',
  Sleeve_L: 'Tay áo trái', Sleeve_R: 'Tay áo phải', ThroneMesh: 'Ngai đối chứng',
  Belt: 'Đai', Cloak: 'Áo choàng', HairBeard: 'Tóc và râu', Robe: 'Áo dài', Tunic: 'Áo trong'
}
const meshName = mesh => mesh.userData.name || mesh.name
let actors = [], clips, frame = 0, playing = false, last, dirty = true

async function read(bytes, variants) {
  const gltf = await new GLTFLoader().parseAsync(Uint8Array.fromBase64(bytes).buffer, '')
  const { scene: root, parser } = gltf
  const meshes = []
  root.traverse(o => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true
    o.frustumCulled = false
    meshes.push(o)
  })
  const materials = new Map()
  if (variants) {
    const ext = 'KHR_materials_variants'
    const names = parser.json.extensions[ext].variants
    const library = await parser.getDependencies('material')
    for (const mesh of meshes) {
      const ref = parser.associations.get(mesh)
      const p = parser.json.meshes[ref.meshes].primitives[ref.primitives]
      const available = {}
      for (const mapping of p.extensions[ext].mappings) {
        for (const i of mapping.variants) available[names[i].name] = library[mapping.material]
      }
      materials.set(mesh, available)
    }
  }
  return { root, meshes, mixer: new T.AnimationMixer(root), materials, animations: gltf.animations }
}

// Sample both boundaries even if glTF optimization removed held keys.
function section(source, name, [start, end]) {
  const tracks = source.tracks.map(track => {
    const sampler = track.createInterpolant()
    const times = [], values = []
    for (let f = start; f <= end; f++) {
      times.push((f - start) / 30)
      values.push(...sampler.evaluate(f / 30))
    }
    return new track.constructor(track.name, times, values)
  })
  return new T.AnimationClip(name, (end - start) / 30, tracks)
}

async function load(piece) {
  const { model, old, clips, stage, ranges } = window.royal[piece]
  const current = await read(model, true)
  const actors = [current]
  if (old) {
    const reference = await read(old, false)
    actors.unshift(reference)
    if (piece === 'queen') {
      const chair = reference.root.getObjectByName('ThroneMesh').clone()
      current.root.getObjectByName('ThroneRoot').add(chair)
      current.meshes.push(chair)
    }
  }
  if (stage) {
    const study = await read(stage, false)
    const source = study.animations[0]
    for (const actor of actors) {
      for (const name of ['KingThroneMesh', 'Socket_Palm_R']) {
        const node = study.root.getObjectByName(name)
        const parent = node.parent === study.root ? actor.root : actor.root.getObjectByName(node.parent.name)
        parent.add(node.clone())
      }
      for (const track of source.tracks) {
        if (!actor.root.getObjectByName(track.name.split('.')[0])) throw new Error(track.name)
      }
    }
    return { actors, clips: Object.fromEntries(Object.entries(ranges).map(([name, range]) =>
      [name, section(source, name, range)])) }
  }
  return {
    actors,
    // 6C strips UUIDs for reproducible archives. Three caches actions by UUID.
    clips: clips ? Object.fromEntries(Object.entries(clips).map(([k, v]) =>
      [k, T.AnimationClip.parse({ ...v, uuid: T.MathUtils.generateUUID() })]))
      : Object.fromEntries(current.animations.map(c => [c.name, c]))
  }
}

function surface() {
  const piece = $('piece').value
  const hidden = new Set([...$('layers').querySelectorAll('input:not(:checked)')].map(e => e.value))
  if ($('view').value === 'back' || /^(Stand|Walk|Look|TurnLeft|TurnRight)$/.test($('clip').value))
    hidden.add('ThroneMesh')
  for (const actor of actors) {
    if (window.royal[piece].stage) {
      actor.root.getObjectByName('KingThroneMesh').visible = $('clip').value === 'Posture'
      actor.root.getObjectByName('Socket_Palm_R').visible = $('clip').value === 'Handle'
    }
    for (const mesh of actor.meshes) {
      mesh.visible = !hidden.has(meshName(mesh))
      const choices = actor.materials.get(mesh)
      if (!choices) continue
      mesh.material = choices[$('faction').value]
      mesh.material.normalScale.setScalar($('normal').checked ? 1 : 0)
    }
  }
  const captions = $('captions')
  captions.replaceChildren()
  const count = window.royal[piece].triangles.toLocaleString('vi')
  const title = piece === 'knight' ? 'Mã  ·  Chuẩn M2' : 'M2'
  const labels = [title + '  ·  ' + $('faction').value + '  ·  ' + count + ' △']
  if ($('compare').checked) labels.unshift('6C  ·  20k')
  for (const text of labels) {
    const label = document.createElement('span')
    label.textContent = text
    captions.appendChild(document.createElement('div')).append(label)
  }
  dirty = true
}

function seek(value) {
  frame = value
  $('frame').value = frame
  document.querySelector('output').textContent = 'F' + $('frame').value + ' / ' + $('frame').max
  for (const actor of actors) {
    actor.action.paused = false
    actor.mixer.setTime(frame / 30)
    actor.root.updateMatrixWorld(true)
  }
  const root = actors.at(-1).root
  const focus = $('view').value === 'face'
  const knight = $('piece').value === 'knight'
  const point = root.getObjectByName(focus ? 'Head' : knight ? 'KnightRoot' : 'Pelvis')
    .getWorldPosition(new T.Vector3())
  if (focus) point.y += knight ? .005 : $('piece').value === 'king' ? .004 : .009
  else if (['front','back'].includes($('view').value)) point.y += .007
  else point.y = $('view').value === 'below' ? .02 : $('piece').value === 'king' ? .055 : .051
  const delta = point.clone().sub(center)
  camera.position.add(delta)
  orbit.target.add(delta)
  center.copy(point)
  dirty = true
}

function resetView() {
  seek(frame)
  const view = $('view').value
  const yaw = ({ face: -20, below: 0, front: -28, back: 172 })[view] ?? Number(view)
  const pitch = view === 'below' ? -82 : view === 'front' ? 24 : 6
  orbit.target.copy(center)
  camera.position.setFromSphericalCoords(.25, T.MathUtils.degToRad(90 - pitch), T.MathUtils.degToRad(yaw)).add(center)
  camera.zoom = 1
  orbit.update()
  dirty = true
}

function play(on) {
  playing = on
  $('play').textContent = on ? 'Dừng' : 'Phát'
  last = performance.now()
}

function chooseClip() {
  play(false)
  const clip = clips[$('clip').value]
  $('frame').max = Math.round(clip.duration * 30)
  for (const actor of actors) {
    actor.mixer.stopAllAction()
    const action = actor.mixer.clipAction(clip)
    if (action.getClip() !== clip) throw new Error('Sai clip ' + clip.name)
    action.reset().setLoop(T.LoopOnce, 1).play()
    action.clampWhenFinished = true
    actor.action = action
  }
  frame = $('clip').value === 'SeatedCheek' ? 90 : 0
  surface()
  resetView()
}

async function choosePiece() {
  play(false)
  const piece = $('piece').value
  document.body.dataset.ready = ''
  $('status').textContent = 'Đang mở mô hình…'
  for (const el of document.querySelectorAll('button,input,select')) el.disabled = true
  try {
    if (!actorCache.has(piece)) actorCache.set(piece, await load(piece))
    actors = actorCache.get(piece).actors
    clips = actorCache.get(piece).clips
    $('clip').replaceChildren()
    for (const name of Object.keys(clips)) {
      $('clip').add(new Option(window.royal[piece].labels?.[name] || name.replaceAll('_', ' '), name))
    }
    $('layers').replaceChildren()
    for (const mesh of actors.at(-1).meshes) {
      const label = document.createElement('label')
      const input = document.createElement('input')
      input.type = 'checkbox'
      input.value = meshName(mesh)
      input.checked = true
      label.append(layerNames[input.value] || input.value, input)
      $('layers').append(label)
    }
    if (piece === 'knight') $('compare').checked = false
    chooseClip()
    $('status').textContent = ''
    document.body.dataset.ready = piece
  } catch (error) {
    $('status').textContent = error.message
    console.error(error)
  } finally {
    for (const el of document.querySelectorAll('button,input,select')) el.disabled = false
    $('compare').disabled = piece === 'knight'
  }
}

function draw() {
  const visible = $('compare').checked ? actors : actors.slice(-1)
  const width = canvas.clientWidth / visible.length, height = canvas.clientHeight
  const view = $('view').value
  const piece = $('piece').value
  const face = { queen: 48, king: 42, knight: 33 }[piece]
  const detail = { face, below: 84, front: 46, back: 54 }[view]
  const span = detail || (piece === 'knight' ? 138 : 122)
  const unit = .0005 * span / Math.min(detail ? width : width * 1.3, height)
  camera.left = -width * unit
  camera.right = width * unit
  camera.bottom = -height * unit
  camera.top = height * unit
  camera.updateProjectionMatrix()
  visible.forEach(({ root }, i) => {
    scene.add(root)
    renderer.setViewport(i * width, 0, width, height)
    renderer.setScissor(i * width, 0, width, height)
    renderer.render(scene, camera)
    scene.remove(root)
  })
  dirty = false
}

$('piece').onchange = choosePiece
$('clip').onchange = chooseClip
$('view').onchange = () => { surface(); resetView() }
$('reset').onclick = resetView
for (const name of ['layers', 'compare', 'faction', 'normal']) $(name).onchange = surface
$('play').onclick = () => play(!playing)
$('frame').oninput = () => { play(false); seek(Number($('frame').value)) }
orbit.addEventListener('change', () => { dirty = true })
new ResizeObserver(() => {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
  dirty = true
}).observe(canvas)
renderer.setAnimationLoop(now => {
  if (!actors.length) return
  if (playing) {
    const elapsed = T.MathUtils.clamp(now - last, 0, 100)
    last = now
    const next = frame + elapsed * .03 * Number($('speed').value)
    seek(T.MathUtils.euclideanModulo(next, Number($('frame').max)))
  }
  if (dirty) draw()
})
choosePiece()
