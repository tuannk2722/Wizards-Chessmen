import * as T from 'three'
import { queenScene } from './queen-scene.js'

const $ = (id) => document.getElementById(id)
const labels = {
  Hands: 'Thế tay',
  Ball: 'Quả cầu',
  Box: 'Hộp nhỏ',
  Rod: 'Trụ nhỏ',
  Handle: 'Trụ lớn',
  Block: 'Khối hai tay',
  Rim: 'Mép phẳng',
  Throne: 'Ngai cố định',
}
const params = new URLSearchParams(location.search)
for (const [k, v] of Object.entries(labels)) $('clip').add(new Option(v, k))
for (const id of ['lod', 'clip', 'zoom', 'angle']) {
  const v = params.get(id)
  if ([...$(id).options].some((o) => o.value === v)) $(id).value = v
}
if (!params.has('clip')) $('clip').value = 'Throne'
$('lod').onchange = () => {
  for (const id of ['lod', 'clip', 'zoom', 'angle', 'time']) params.set(id, $(id).value)
  location.search = params
}

async function main() {
  const stem = $('lod').value + '-grip'
  const { info, root, renderer, canvas, cam, orbit, skins, scene, mixer, animations } = await queenScene(stem)
  let start,
    max,
    t = 0,
    playing = false,
    dir = 1
  info.poses.forEach((name, i) => $('pose').add(new Option(name, (i + 1) * info.step)))
  const lastFocus = new T.Vector3(),
    shift = new T.Vector3()
  const focus = { left: root.getObjectByName('Middle_01_L'), right: root.getObjectByName('Middle_01_R') }
  const thumbs = { left: root.getObjectByName('Thumb_02_L'), right: root.getObjectByName('Thumb_02_R') }
  const pad = root.getObjectByName('Thumb_03_L')
  const smallGrip = () => ['Ball', 'Box', 'Rod'].includes($('clip').value) && $('zoom').value === 'left'
  function draw(frame) {
    t = T.MathUtils.clamp(frame, 0, max)
    mixer.setTime(Math.min((start + t) / 30, animations[0].duration - 1e-6))
    const side = $('zoom').value
    const thumb = smallGrip() ? pad : thumbs[side] || thumbs.left
    const finger =
      $('angle').value === 'thumb' || ($('angle').value === 'axis' && smallGrip()) ? thumb : focus[side]
    if (finger) {
      finger.getWorldPosition(shift).sub(lastFocus)
      orbit.target.add(shift)
      cam.position.add(shift)
      lastFocus.add(shift)
    }
    if (!$('pose').hidden) {
      const index = Math.round(t / info.step) - 1
      $('pose').selectedIndex = Math.max(0, Math.min(index, info.poses.length - 1))
    }
    $('time').value = Math.round(t)
    document.querySelector('output').value = Math.round(t) + ' / ' + max
    for (const o of skins) o.visible = $('cloth').checked || o.name === 'Body'
    renderer.render(scene, cam)
  }
  let positioning = false
  function view() {
    positioning = true
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.setSize(w, h, false)
    const z = $('zoom').value,
      thumb = $('angle').value === 'thumb',
      above = $('angle').value === 'axis',
      close = thumb && smallGrip(),
      angle = above ? 180 : close ? -58 : thumb ? (z === 'right' ? 98 : -98) : +$('angle').value
    const elevation = above ? 3.27 : close ? 0.12 : thumb ? 0.57 : angle === 270 ? -7 : angle === 0 ? 0 : 0.18
    const half =
      (thumb || (above && smallGrip()) ? 0.006 : { all: 0.058, arms: 0.032, left: 0.012, right: 0.012 }[z]) *
      Math.max(1, h / w)
    cam.top = half
    cam.bottom = -half
    cam.right = (half * w) / h
    cam.left = -cam.right
    cam.zoom = 1
    cam.updateProjectionMatrix()
    const x = $('clip').value === 'Throne' ? 0.009 : 0.013
    orbit.target.set(
      z === 'left' ? x : z === 'right' ? -x : 0,
      z === 'all' ? 0.047 : 0.054,
      z === 'all' ? 0.015 : 0.019,
    )
    lastFocus.copy(orbit.target)
    const a = (angle * Math.PI) / 180
    cam.position
      .copy(orbit.target)
      .add(new T.Vector3(Math.sin(a), elevation, Math.cos(a)).normalize().multiplyScalar(0.24))
    orbit.update()
    positioning = false
    draw(t)
  }
  function choose() {
    const name = $('clip').value,
      range = info.clips[name]
    $('pose').hidden = name !== 'Hands'
    for (const key of Object.keys(labels)) {
      if (key !== 'Hands') root.getObjectByName(key === 'Throne' ? 'ThroneRoot' : key).visible = name === key
    }
    start = range[0]
    max = range[1] - start
    $('time').max = max
    t = params.has('time') ? +params.get('time') : name === 'Hands' ? +$('pose').value : 60
    params.delete('time')
    view()
  }
  function play(on) {
    playing = on
    $('play').textContent = on ? 'Dừng' : 'Phát'
  }
  $('play').onclick = () => play(!playing)
  $('reverse').onclick = () => {
    dir *= -1
    $('reverse').textContent = dir < 0 ? 'Chiều ngược' : 'Chiều thuận'
  }
  $('clip').onchange = choose
  for (const id of ['pose', 'time'])
    $(id).oninput = () => {
      play(false)
      draw(+$(id).value)
    }
  $('cloth').onchange = () => draw(t)
  $('reset').onclick = window.onresize = $('zoom').onchange = $('angle').onchange = view
  orbit.addEventListener('change', () => {
    if (!positioning) renderer.render(scene, cam)
  })
  choose()
  $('status').textContent = ''
  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    if (playing) draw((t + dir * Math.min(100, now - last) * 0.03 * +$('speed').value + max) % max)
    last = now
  })
  window.lab = { draw, view, root, renderer, info }
}
main().catch((e) => {
  $('status').textContent = 'Không mở được bài thử. ' + e.message
  const retry = document.createElement('button')
  retry.textContent = 'Tải lại'
  retry.onclick = () => location.reload()
  $('status').append(retry)
})
