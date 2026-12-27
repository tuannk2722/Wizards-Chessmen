import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { player, sequence } from './sequence.js'
import { attachThrone, queenMaterials } from './queen-m2.js'

const $ = id => document.getElementById(id)
const scene = new T.Scene()
const camera = new T.OrthographicCamera(-1, 1, 1, -1, .001, 4)
const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
scene.background = new T.Color(0x1c3034)
const key = new T.DirectionalLight(0xffefda, 2)
key.position.set(.42, .63, .65)
const rim = new T.DirectionalLight(0xffefcd, 1.6)
rim.position.set(-.4, .3, -.6)
const grid = new T.GridHelper(1.5, 25, 0x779898, 0x456568)
scene.add(grid, key, rim, new T.HemisphereLight(0xf4ffff, 0xc7aaa0, 1.45))
const directions = ['Nam', 'Đông Nam', 'Đông', 'Đông Bắc', 'Bắc', 'Tây Bắc', 'Tây', 'Tây Nam']
directions.forEach((label, i) => $('heading').add(new Option(label, i)))
for (let i = 1; i <= 7; i++) $('cells').add(new Option(i, i))
$('cells').value = '2'
const actors = {}
let actor, playing = false, previous, fallback, turn
const task = () => $('task').value
const piece = () => $('piece').value
const diagonal = () => Number($('heading').value) % 2 === 1
const walk = () => task() === 'walk'
const speed = () => Number($('speed').value)
const node = name => actor.model.getObjectByName(name)
const point = o => o.getWorldPosition(new T.Vector3())

async function load(id) {
  const { data, manifest } = window.library[id]
  const read = async (name, info) => {
    const bytes = Uint8Array.fromBase64(data[name])
    if (new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex() !== info.sha256)
      throw Error('Sai dữ liệu ' + name)
    return bytes
  }
  const gltf = await new GLTFLoader().parseAsync((await read('model', manifest.model)).buffer, '')
  const model = gltf.scene
  if (id === 'queen') {
    await attachThrone(model, await read('throne', manifest.throne))
    const apply = await queenMaterials(gltf)
    $('faction').onchange = () => { apply($('faction').value); draw() }
    apply($('faction').value)
  }
  model.traverse(o => {
    if (!o.isMesh) return
    o.frustumCulled = false
    if (id === 'queen') return
    o.material.color.set(o.isSkinnedMesh ? 0xf6dbac : 0x70a9a8)
    o.material.roughness = .7
    if (o.material.normalMap) o.material.normalScale.setScalar(.66)
  })
  model.visible = false
  scene.add(model)
  const clips = {}, errors = {}
  for (const [name, c] of Object.entries(manifest.clips)) {
    try {
      const stream = new Blob([await read(name, c)]).stream().pipeThrough(new DecompressionStream('gzip'))
      const clip = T.AnimationClip.parse(await new Response(stream).json())
      // clip-pack omits UUIDs for deterministic bytes. Mixer caches by UUID.
      clip.uuid = T.MathUtils.generateUUID()
      if (!clip.validate() || !clip.name.endsWith('_' + name) || Math.abs(clip.duration - c.duration) > .0001)
        throw Error('Clip hỏng')
      clips[name] = clip
    } catch (e) { errors[name] = e.message }
  }
  actors[id] = Object.assign(player(model, clips), { clips, errors, meta: manifest.clips })
}

function route() {
  const side = task() === 'left' ? 'Left' : 'Right'
  const names = {
    seat: ['SeatedCheek', 'Sit', 'StandUp', 'Stand', 'Look', 'SitDown'],
    rise: ['StandUp', 'Walk', 'TurnRight', 'Walk'],
    walk: [['Walk', Number($('cells').value), diagonal()], ...(turn ? [turn, 'Walk'] : [])]
  }[task()] ?? ['Reach', 'Grip', 'Hold', 'Lift' + side, 'Release' + side]
  return sequence(actor.meta, names, walk() ? Number($('heading').value) * Math.PI / 4 : 0)
}

function pause() {
  playing = false
  $('play').textContent = 'Phát'
}

function reset() {
  pause()
  turn = null
  actor = actors[piece()]
  $('faction').hidden = piece() !== 'queen'
  for (const a of Object.values(actors)) a.model.visible = a === actor
  for (const opt of $('task').options) opt.disabled = piece() === 'king' && opt.value !== 'walk'
  if (piece() === 'king') $('task').value = 'walk'
  $('heading').disabled = $('cells').disabled = !walk()
  if (actor.throne) actor.throne.visible = !walk()
  const plan = route()
  const missing = plan.segments.find(s => !actor.clips[s.name]) ??
    ($('missing').checked && plan.segments[Math.floor(plan.segments.length / 2)])
  fallback = Boolean(missing)
  $('play').disabled = $('time').disabled = $('skip').disabled = fallback
  $('note').textContent = fallback ? 'Thiếu ' + missing.name + ' · Chuyển nhanh đến đích. ' +
    (actor.errors[missing.name] ?? 'Bỏ chọn để thử lại.') : walk() ?
    'Đổi lệnh trên đường thẳng trước pha hãm. Rẽ tại tâm ô rồi đi thêm một ô.' : ''
  if (fallback) {
    // Recover the destination from the command, without replaying intermediate events.
    const last = plan.segments.at(-1)
    const idle = { Stand: 'Stand', Seated: 'Sit', AtRail: 'Reach' }[plan.state]
    const useEnd = last !== missing && actor.clips[last.name]
    if (useEnd) {
      actor.replace(plan, plan.end)
    } else if (actor.clips[idle]) {
      const rest = sequence(actor.meta, [idle], plan.yaw)
      rest.segments[0].offset.add(plan.at)
      actor.start(rest)
    } else {
      actor.model.visible = false
      $('note').textContent += ' Không có tư thế nghỉ, dùng dấu tâm.'
    }
    actor.log.length = 0
    target.position.copy(plan.at)
    target.setDirection(new T.Vector3(Math.sin(plan.yaw), 0, Math.cos(plan.yaw)))
  } else actor.start(plan)
  target.visible = fallback
  draw()
}

const target = new T.ArrowHelper(new T.Vector3(0, 0, 1), new T.Vector3(), .03, 0xffcc77)
scene.add(target)
function draw() {
  if (!actor) return
  const mode = $('zoom').value, view = $('view').value
  const feet = mode === 'feet', hands = mode === 'hands', wide = mode === 'wide'
  actor.model.traverse(o => { if (o.isSkinnedMesh) o.visible = !feet || o.name === 'Body' })
  const position = fallback ? target.position.clone() : point(actor.root)
  const center = position.clone()
  center.y += feet ? .008 : .042
  if (hands && !fallback) center.copy(point(node('Hand_L'))).lerp(point(node('Hand_R')), .5)
  const plan = actor.plan
  if (wide && !fallback) center.copy(plan.at).multiplyScalar(.5).y = .04
  const aspect = canvas.clientWidth / canvas.clientHeight
  const span = wide ? (fallback ? .18 : plan.at.length() + .19) : feet ? .044 : hands ? .058 : .146
  const h = span / Math.min(1, aspect) / 2
  const angle = T.MathUtils.degToRad(view === 'board' ? 35 : Number(view))
  camera.position.set(Math.sin(angle), view === 'board' ? 1.25 : feet ? .08 : .22, Math.cos(angle)).add(center)
  camera.lookAt(center)
  Object.assign(camera, { left: -h * aspect, right: h * aspect, top: h, bottom: -h })
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
  const change = !fallback && walk() && !turn && !diagonal() && actor.frame < plan.end - 46
  $('extend').disabled = !change || Number($('cells').value) === 7
  $('left').disabled = $('right').disabled = !change || piece() === 'king' ||
    !actor.clips.TurnLeft || !actor.clips.TurnRight
  $('time').max = fallback ? 1 : plan.end
  $('time').value = fallback ? 1 : actor.frame
  if (fallback) {
    $('phase').textContent = 'Đã đồng bộ · ' + target.position.toArray().map(x => Math.round(x * 1000)).join(', ') + ' mm'
    return
  }
  const s = plan.segments.find(x => actor.frame <= x.end)
  const mark = plan.events.findLast(e => e.frame <= actor.frame && e.index === s.index)
  $('phase').textContent = [s.name === 'Walk' ? 'Đi' : actor.meta[s.name].label,
    mark?.name + (actor.attached ? ' · Đang giữ ngai' : ''), actor.frame.toFixed(1) + ' / ' + plan.end,
    'X ' + Math.round(position.x * 1000) + '  Z ' + Math.round(position.z * 1000) + ' mm'].join('   ·   ')
}

function tick(now) {
  if (playing && !document.hidden && now > previous) {
    const delta = (now - previous) * .03 * speed()
    actor.advance(delta)
    if (actor.frame >= actor.plan.end || actor.frame <= 0) pause()
    draw()
  }
  previous = Math.max(previous ?? now, now)
  requestAnimationFrame(tick)
}

async function main() {
  await Promise.all(['queen', 'king'].map(load))
  for (const id of ['piece', 'task', 'heading', 'cells', 'missing']) $(id).onchange = reset
  for (const id of ['view', 'zoom']) $(id).onchange = draw
  for (const id of ['extend', 'left', 'right']) $(id).onclick = () => {
    if (id === 'extend') $('cells').value = Number($('cells').value) + 1
    else {
      // The last chance to leave the repeat is frame 74 plus 84 per extra cell.
      $('cells').value = 1 + Math.max(0, Math.ceil((actor.frame - 74) / 84))
      turn = id === 'left' ? 'TurnLeft' : 'TurnRight'
    }
    actor.replace(route())
    $('note').textContent = turn ? 'Đã nhận lệnh · ' + $(id).textContent : 'Nối thêm một ô cùng pha trụ.'
    draw()
  }
  $('reset').onclick = reset
  $('time').oninput = () => { pause(); actor.seek(Number($('time').value)); draw() }
  $('skip').onclick = () => { pause(); actor.seek(actor.plan.end); draw() }
  $('play').onclick = () => {
    if (playing) return pause()
    if (speed() > 0 && actor.frame === actor.plan.end) actor.start(actor.plan)
    if (speed() < 0 && actor.frame === 0) actor.seek(actor.plan.end)
    playing = true
    previous = performance.now()
    $('play').textContent = 'Dừng'
  }
  document.onvisibilitychange = () => { if (document.hidden) pause() }
  new ResizeObserver(() => { renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); draw() }).observe(canvas)
  reset()
  window.joinQA = { get actor() { return actor }, actors, draw, route, sequence, renderer }
  requestAnimationFrame(tick)
}
main().catch(e => { $('phase').textContent = e.message + ' · Kiểm tra thư viện rồi tải lại'; console.error(e) })
