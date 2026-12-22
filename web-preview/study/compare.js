import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const $ = id => document.getElementById(id)
const catalog = JSON.parse($('catalog').textContent)
// Absolute Blender frames. At native speed the shorter excerpt holds its last frame.
const phases = {
  stand: ['Dáng đứng', 'gait', [1, 1], [0, 0], 'Tư thế đầu của hai bài đi.'],
  walk: ['Đi · bốn bước', 'gait', [33, 73], [39, 95], 'Rig 05 đi vòng. Hai bản mới đi thẳng.'],
  turn: ['Đổi hướng', 'gait', [151, 221], [121, 210], 'Rig 05 vừa đi vừa quay và với tay. Bài 3D xoay tại chỗ.'],
  reach: ['Với tay', 'lift', [151, 229], [0, 39], 'So thời điểm đưa tay lên mép ngai.'],
  grip: ['Nắm mép ngai', 'lift', [229, 237], [39, 58], 'So ngón cái, lòng tay và ống tay.'],
  hold: ['Giữ trước khi nhấc', 'lift', [237, 241], [58, 62], 'Hai tay đã khép, đế ngai còn trên sàn.'],
  lift: ['Nâng ngai', 'lift', [241, 260], [62, 86], 'Rig 05 lấy đà vung. Bài 3E chuẩn bị xoay.'],
  swing: ['Vung ngai · chỉ Rig 05', null, [261, 297], null, 'Đối chứng lịch sử. 3E chưa có đòn vung.'],
}
const clips = catalog['20-cheek']?.clips
if (clips) {
  phases.seat = ['Ngồi · đối chứng 3B', 'seat', null, [0, 0], 'Tư thế trước khi diễn xuất.']
  phases.cheek = [
    'Chống má · 5C', 'cheek', null, null, 'Trái và phải tính theo Hậu. Đổi kiểu hoặc tay để so cùng khung trong 6 giây.',
  ]
}
for (const [id, [text]] of Object.entries(phases)) $('phase').add(new Option(text, id))
const params = new URLSearchParams(location.search)
const initial = params.get('phase')
$('phase').value = Object.hasOwn(phases, initial) ? initial : clips ? 'cheek' : 'walk'
let clip = clips && Object.hasOwn(clips, params.get('clip')) ? params.get('clip') : 'Palm_L'
const layers = new Map([...$('layers').querySelectorAll('input')].map(input => [input.dataset.layer, input]))
const variantButtons = [...$('gesture').querySelectorAll('button')]
const cheek = () => $('phase').value === 'cheek'
function showVariant() {
  const [style, side] = clip.split('_')
  for (const button of variantButtons)
    button.setAttribute('aria-pressed', String(button.dataset.style === style || button.dataset.side === side))
}
const pending = new Map()
window.receiveModel = (id, text) => pending.get(id)?.(text)

async function load(id) {
  const meta = catalog[id]
  const text = await new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    pending.set(id, resolve)
    tag.src = meta.sha + '.js'
    tag.onload = tag.onerror = () => {
      pending.delete(id)
      tag.remove()
      reject(Error('Thiếu dữ liệu ' + id))
    }
    document.head.append(tag)
  })
  const bytes = Uint8Array.fromBase64(text)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  if (new Uint8Array(digest).toHex() !== meta.sha) throw Error('Sai mã băm ' + id)
  const { scene: model, animations } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const mixer = new T.AnimationMixer(model)
  const action = mixer.clipAction(animations[0]).setLoop(T.LoopOnce, 1).play()
  action.clampWhenFinished = true
  const meshes = []
  model.traverse(o => {
    if (!o.isMesh) return
    o.frustumCulled = false
    const prop = ['queen_throne', 'ThroneMesh'].includes(o.name)
    const cloth = !prop && !['Body', 'Crown', 'figure'].includes(o.name)
    o.material = o.material.clone()
    o.material.color.set(prop ? 0x85adab : 0xf6dbac)
    o.material.roughness = .72
    o.material.normalScale.setScalar(.66)
    if (['Body', 'Skirt'].includes(o.name) && o.material.normalMap)
      o.material.defines.USE_PACKED_NORMALMAP = 1
    meshes.push({ o, cloth, prop, normal: o.material.normalMap })
  })
  return { id, model, mixer, action, meshes, meta }
}

function panel(name) {
  const el = document.createElement('article')
  el.innerHTML = '<h2>' + name + '</h2><small></small><canvas></canvas><output></output>'
  $('panels').append(el)
  const canvas = el.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene()
  const key = new T.DirectionalLight(0xfff1de, 2.25)
  const rim = new T.DirectionalLight(0xffe5bd, 1.4)
  key.position.set(-.4, .7, .46)
  rim.position.set(.3, .12, -.4)
  const grid = new T.GridHelper(.5, 50, 0x506c70, 0x314348)
  grid.position.y = -.0001
  scene.add(key, rim, new T.HemisphereLight(0xf2faff, 0xc9aaa2, 1.47), grid)
  scene.background = new T.Color(0x1a272a)
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, .001, .8)
  return { el, canvas, renderer, scene, cam, grid }
}
const panels = ['Rig 05', 'Master Rig', 'Hậu 20k'].map(panel)
const cache = new Map()
let views = [], progress = 0, playing = false, last = 0

function draw(view, seconds, fraction) {
  const { el, canvas, renderer, scene, cam, grid, actor, frames: [start, end] } = view
  const { model, mixer, action, meta, meshes } = actor
  const frame = $('sync').value === 'real' ? Math.min(end, start + seconds * meta.fps)
    : start + (end - start) * fraction
  action.paused = false
  mixer.setTime((frame - meta.first) / meta.fps)
  model.updateMatrixWorld(true)
  const at = name => model.getObjectByName(name).getWorldPosition(new T.Vector3())
  const heading = $('follow').checked ? model.getObjectByName('Root').quaternion : new T.Quaternion()
  const focus = $('focus').value
  const side = cheek() ? clip.at(-1) : 'L'
  grid.visible = !['bottom', 'cuff'].includes(focus)
  const center = at('Root')
  center.y = .047
  let span = .118, height = .14
  if (['lift', 'swing'].includes($('phase').value) && $('prop').checked) span = .175
  if (focus === 'legs' || focus === 'bottom') {
    center.y = focus === 'legs' ? .025 : .005
    span = .065
    height = focus === 'legs' ? .04 : -8
  } else if (focus === 'hands') {
    center.copy(at('Hand_L')).lerp(at('Hand_R'), .5)
    span = .054
  } else if (focus === 'face') {
    center.copy(at('Head')).lerp(at('Hand_' + side), .3)
    span = .045
  } else if (focus === 'palm' || focus === 'other') {
    const hand = focus === 'palm' ? side : side === 'L' ? 'R' : 'L'
    center.copy(at('Hand_' + hand)).lerp(at('Middle_03_' + hand), .55)
    span = .022
    height = .03
  } else if (focus === 'nape') {
    center.copy(at('Neck')).lerp(at('Head'), .55)
    span = .032
    height = 0
  } else if (focus === 'elbow') {
    center.copy(at('Forearm_' + side))
    span = .024
    height = 0
  } else if (focus === 'cuff') {
    center.copy(at('Hand_' + side))
    span = .038
    height = cheek() && at('Hand_' + side).y > at('Forearm_' + side).y ? .95 : -1.9
  }
  const angle = T.MathUtils.degToRad(+$('angle').value)
  const direction = new T.Vector3(Math.sin(angle), height, Math.cos(angle)).applyQuaternion(heading)
  cam.position.copy(center).addScaledVector(direction.normalize(), .25)
  cam.lookAt(center)
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!w || !h) return
  const half = Math.max(span, span * .8 * h / w) / 2
  Object.assign(cam, { left: -half * w / h, right: half * w / h, top: half, bottom: -half })
  cam.updateProjectionMatrix()
  if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
  for (const { o, cloth, prop, normal } of meshes) {
    const layer = cheek() && layers.get(o.name)
    o.visible = (!cloth || $('cloth').checked) && (!prop || $('prop').checked) && (!layer || layer.checked)
    const map = $('normal').checked ? normal : null
    if (map !== o.material.normalMap) {
      o.material.normalMap = map
      o.material.needsUpdate = true
    }
  }
  renderer.render(scene, cam)
  const local = frame - (cheek() ? start : meta.first)
  el.querySelector('output').textContent = 'Khung ' +
    (cheek() ? local.toFixed(1) + ' / 180 · GLB ' : '') + frame.toFixed(1) +
    '  ·  ' + (local / meta.fps).toFixed(2) + ' s'
}

function duration() {
  return Math.max(...views.map(v => (v.frames[1] - v.frames[0]) / v.actor.meta.fps))
}
function seek(t) {
  progress = T.MathUtils.clamp(t, 0, 1)
  $('time').value = +$('time').max * progress
  for (const view of views) draw(view, progress * duration(), progress)
}
function play(on) {
  if (playing === on) return
  playing = on
  $('play').textContent = on ? 'Dừng' : 'Phát'
  if (!on) return
  if (progress === ($('reverse').checked ? 0 : 1)) seek(1 - progress)
  last = performance.now()
}
function loop(now) {
  requestAnimationFrame(loop)
  if (!playing) return
  const sign = $('reverse').checked ? -1 : 1
  seek(progress + sign * Math.max(0, now - last) * +$('speed').value / (1000 * duration()))
  last = now
  if (sign > 0 ? progress === 1 : progress === 0) play(false)
}
async function choose() {
  play(false)
  document.body.removeAttribute('data-ready')
  $('notice').textContent = 'Đang kiểm tra dữ liệu…'
  $('phase').disabled = $('play').disabled = $('time').disabled = true
  for (const button of variantButtons) button.disabled = true
  for (const v of views) v.scene.remove(v.actor.model)
  views = []
  const [, study, old, current, note] = phases[$('phase').value]
  $('prop').checked = study !== 'gait'
  $('focus').value = ['grip', 'hold'].includes($('phase').value) ? 'hands' : 'full'
  for (const option of $('focus').options)
    if (['palm', 'other', 'nape'].includes(option.value)) option.hidden = !cheek()
  $('beats').hidden = $('gesture').hidden = $('layers').hidden = !cheek()
  $('time').max = cheek() ? 180 : 1000
  $('time').step = cheek() ? .25 : 1
  $('sync').hidden = cheek()
  $('follow').parentElement.hidden = cheek()
  if (cheek()) {
    showVariant()
    $('angle').value = clip.endsWith('_L') ? '45' : '-45'
  }
  $('note').textContent = note
  try {
    for (const [i, v] of panels.entries()) {
      const frames = i ? (cheek() ? clips[clip] : current) : old
      v.el.hidden = !frames
      if (!frames) continue
      const id = i ? (i === 1 ? 'Master-' : '20-') + study : 'rig05'
      if (!cache.has(id)) cache.set(id, await load(id))
      v.actor = cache.get(id)
      v.frames = frames
      v.scene.add(v.actor.model)
      views.push(v)
      const m = v.actor.meta
      v.el.querySelector('small').textContent =
        m.joints + ' xương · ' + m.fps + ' fps · ' + (m.bytes / 1e6).toFixed(2) + ' MB / tệp'
    }
    $('notice').textContent = ''
    document.body.dataset.ready = $('phase').value
    seek(0)
    $('play').disabled = $('time').disabled = !duration()
    for (const button of variantButtons) button.disabled = false
  } catch (error) {
    document.body.removeAttribute('data-ready')
    $('notice').textContent = error.message + ' '
    const retry = document.createElement('button')
    retry.textContent = 'Thử lại'
    retry.onclick = choose
    $('notice').append(retry)
  } finally {
    $('phase').disabled = false
  }
}
$('phase').onchange = choose
$('time').oninput = () => { play(false); seek(+$('time').value / +$('time').max) }
$('play').onclick = () => play(!playing)
$('reset').onclick = () => { play(false); seek(0) }
for (const button of $('beats').children)
  button.onclick = () => { play(false); seek(+button.value / +$('time').max) }
for (const button of variantButtons) button.onclick = () => {
  play(false)
  const [style, side] = clip.split('_')
  const next = button.dataset.side || side
  if (next !== side && Math.abs(+$('angle').value) < 180) $('angle').value = String(-$('angle').value)
  clip = (button.dataset.style || style) + '_' + next
  for (const v of views) v.frames = clips[clip]
  showVariant()
  seek(progress)
}
$('focus').onchange = () => {
  if (cheek()) {
    const sign = clip.endsWith('_L') ? 1 : -1
    if ($('focus').value === 'nape') $('angle').value = '180'
    else if ($('focus').value === 'other') $('angle').value = String(-45 * sign)
    else if ($('focus').value === 'cuff') $('angle').value = '0'
    else if (['palm', 'face', 'elbow'].includes($('focus').value)) $('angle').value = String(45 * sign)
  }
  seek(progress)
}
for (const layer of layers.values()) layer.onchange = () => seek(progress)
for (const id of ['sync', 'angle', 'cloth', 'prop', 'follow', 'normal'])
  $(id).onchange = () => seek(progress)
window.onresize = () => seek(progress)
if (params.has('qa')) window.lab = {
  seek(t) { play(false); seek(t) },
  get views() { return views },
}
choose()
requestAnimationFrame(loop)
