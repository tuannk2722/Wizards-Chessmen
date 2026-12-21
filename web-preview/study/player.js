import * as T from 'three'
import { queenScene } from './queen-scene.js'

const $ = (id) => document.getElementById(id)
const study = document.documentElement.dataset.study
const lift = study === 'lift'
document.title = lift ? 'Hậu · Nâng, xoay và đặt ngai 3E' : 'Hậu · Bước đi và xoay người 3D'
document.querySelector('strong').textContent = lift ? 'HẬU · 3E' : 'HẬU · 3D'
const clips = lift
  ? { LiftLeft: 'Nâng và xoay trái', LiftRight: 'Nâng và xoay phải' }
  : { Walk: 'Đi một ô', TurnLeft: 'Xoay trái 90°', TurnRight: 'Xoay phải 90°' }
for (const [key, label] of Object.entries(clips)) $('clip').add(new Option(label, key))
const params = new URLSearchParams(location.search)
const selects = ['lod', 'clip', 'angle', 'zoom', 'speed']
const checks = ['cloth', 'grid']
if (lift) {
  $('phase').hidden = $('throne').parentElement.hidden = false
  checks.push('throne')
  $('zoom').add(new Option('Hai tay', 'hands'))
  $('zoom').add(new Option('Tay trái', 'left'))
  $('zoom').add(new Option('Tay phải', 'right'))
  $('angle').add(new Option('Chéo phải', '-45'))
  $('angle').add(new Option('Dưới ống tay', 'cuff'))
  $('angle').add(new Option('Chéo bên hông', 'side'), 0)
  $('angle').value = 'side'
}
for (const id of selects) {
  const value = params.get(id)
  if ([...$(id).options].some((o) => o.value === value)) $(id).value = value
}
for (const id of checks) $(id).checked = params.get(id) !== '0'
$('lod').onchange = () => {
  for (const id of [...selects, 'time']) params.set(id, $(id).value)
  for (const id of checks) params.set(id, $(id).checked ? '1' : '0')
  location.search = params
}

async function main() {
  const { info, root, renderer, canvas, cam, orbit, skins, scene, mixer, animations } = await queenScene(
    $('lod').value + '-' + study,
  )
  // As on Body, keep sampled normals facing outward along the thin hem.
  const skirt = root.getObjectByName('Skirt').material
  if (skirt.normalMap) skirt.defines.USE_PACKED_NORMALMAP = 1
  const travel = root.getObjectByName('Root')
  const throne = root.getObjectByName('ThroneRoot')
  const left = root.getObjectByName('Middle_01_L')
  const right = root.getObjectByName('Middle_01_R')
  const grid = new T.GridHelper(0.36, 36, 0x63918c, 0x355054)
  scene.add(grid)
  const anchor = new T.Vector3(),
    shift = new T.Vector3(),
    other = new T.Vector3()
  const framing = { all: [116, 47], legs: [66, 25], feet: [44, 9], hands: [44], left: [19], right: [19] }
  const sign = () => ($('clip').value === 'LiftLeft' ? 1 : -1)
  let start,
    max,
    t,
    playing = false,
    dir = 1

  function focus(target) {
    const zoom = $('zoom').value
    if (zoom === 'left') return left.getWorldPosition(target)
    if (zoom === 'right') return right.getWorldPosition(target)
    if (zoom === 'hands') return left.getWorldPosition(target).lerp(right.getWorldPosition(other), 0.5)
    // Keep the camera still while the throne travels through a quarter circle.
    if (lift && zoom === 'all') return target.set(sign() * 0.01, 0.047, 0.01)
    return travel.getWorldPosition(target).setY(framing[zoom][1] / 1000)
  }
  function draw(frame) {
    t = T.MathUtils.clamp(frame, 0, max)
    mixer.setTime(Math.min((start + t) / 30, animations[0].duration - 1e-6))
    // Follow the path, leaving the side-to-side weight shift visible.
    focus(shift).sub(anchor)
    orbit.target.add(shift)
    cam.position.add(shift)
    anchor.add(shift)
    for (const o of skins) o.visible = $('cloth').checked || o.name === 'Body'
    grid.visible = $('grid').checked
    if (lift) throne.visible = $('throne').checked
    $('time').value = Math.round(t)
    document.querySelector('output').value = Math.round(t) + ' / ' + max
    renderer.render(scene, cam)
  }

  function view() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.setSize(w, h, false)
    const [height] = framing[$('zoom').value]
    cam.top = (height / 2000) * Math.max(1, h / w)
    cam.bottom = -cam.top
    cam.right = (cam.top * w) / h
    cam.left = -cam.right
    cam.zoom = 1
    cam.updateProjectionMatrix()
    orbit.target.copy(anchor)
    const angle = $('angle').value
    const a = T.MathUtils.degToRad({ top: 0, 270: 0, cuff: 0, side: -45 * sign() }[angle] ?? +angle)
    const elevation = { top: 12, 270: -9, cuff: -0.65, 0: 0, side: 0.31 }[angle] ?? 0.18
    cam.position
      .copy(orbit.target)
      .add(new T.Vector3(Math.sin(a), elevation, Math.cos(a)).normalize().multiplyScalar(0.24))
    orbit.update()
    draw(t)
  }

  function play(on) {
    playing = on
    $('play').textContent = on ? 'Dừng' : 'Phát'
  }
  function choose() {
    play(false)
    const range = info.clips[$('clip').value]
    start = range[0]
    max = range[1] - start
    $('time').max = max
    const initial = parseInt(params.get('time'), 10)
    t = Number.isFinite(initial) ? initial : dir === 1 ? 0 : max
    params.delete('time')
    view()
  }
  $('clip').onchange = choose
  $('play').onclick = () => {
    if (!playing && t === (dir > 0 ? max : 0)) draw(dir > 0 ? 0 : max)
    play(!playing)
  }
  $('reverse').onclick = () => {
    dir *= -1
    $('reverse').textContent = dir < 0 ? '← Ngược' : 'Thuận →'
    $('reverse').setAttribute('aria-pressed', String(dir < 0))
  }
  $('time').oninput = () => {
    play(false)
    draw(+$('time').value)
  }
  $('phase').onchange = () => {
    if (!$('phase').value) return
    play(false)
    draw(+$('phase').value)
    $('phase').value = ''
  }
  for (const id of checks) $(id).onchange = () => draw(t)
  $('reset').onclick = $('zoom').onchange = $('angle').onchange = window.onresize = view
  orbit.addEventListener('change', () => renderer.render(scene, cam))
  $('status').textContent = ''
  choose()
  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    if (playing) {
      draw(t + dir * T.MathUtils.clamp(now - last, 0, 100) * 0.03 * +$('speed').value)
      // Each exercise ends in a different position, so stop instead of wrapping.
      if (t === (dir > 0 ? max : 0)) play(false)
    }
    last = now
  })
  window.lab = { draw, view, root, renderer, info, orbit, grid, mixer, animations }
}

main().catch((e) => {
  $('status').textContent = 'Không mở được bài thử. ' + e.message
  const retry = document.createElement('button')
  retry.textContent = 'Tải lại'
  retry.onclick = () => location.reload()
  $('status').append(retry)
})
