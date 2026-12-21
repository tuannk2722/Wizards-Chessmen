import * as T from 'three'

const $ = id => document.getElementById(id)
const labels = {
  Idle: 'Đứng nghỉ', Shoulders: 'Nâng và hạ vai', Elbows: 'Gập và duỗi khuỷu',
  Wrists: 'Xoay cổ tay', Hands: 'Mở và nắm bàn tay', Posture: 'Đứng lên và ngồi xuống',
  Walk: 'Đi một ô · 60 mm', TurnLeft: 'Xoay trái 90°', TurnRight: 'Xoay phải 90°',
  Handle: 'Cầm chuôi kiếm'
}

export function player(model, animations, scene, camera, orbit, draw, frame) {
  const clips = JSON.parse($('motion-data').textContent)
  const select = $('clip'), slider = $('time'), button = $('play')
  const grid = new T.GridHelper(.36, 6, 0xc9a874, 0x719090)
  grid.position.set(.03, -.00015, .03)
  grid.material.transparent = true
  grid.material.opacity = .45
  scene.add(grid)
  const mixer = new T.AnimationMixer(model)
  const action = mixer.clipAction(animations[0])
  action.clampWhenFinished = true
  action.setLoop(T.LoopOnce, 1).play()
  for (const id of Object.keys(clips)) select.add(new Option(labels[id], id))
  const initial = location.hash.slice(1)
  select.value = Object.hasOwn(clips, initial) ? initial : 'Idle'
  const bone = id => model.getObjectByName(id)
  let start, end, value, raf, last
  function focus() {
    const view = $('view').value
    const anchor = view === 'grip' ? 'Hand_R' : /^(hand|palm|cuff)[LR]$/.test(view) ? 'Hand_' + view.at(-1)
      : /^arm[LR]$/.test(view) ? 'Forearm_' + view.at(-1)
      : view === 'face' ? 'Head' : view === 'knee' ? 'Shin_L'
      : view === 'hip' ? 'Pelvis' : 'Root'
    const target = bone(anchor).getWorldPosition(new T.Vector3())
    if (anchor === 'Root') {
      if (select.value === 'Posture') target.z = .021
      target.y = ['bottom', 'hem', 'shoes'].includes(view) ? .009 : ['back','torso','pitR','pitL'].includes(view) ? .077 : .056
    } else if (anchor === 'Head') target.y += .004
    else if (anchor.startsWith('Hand') && !view.startsWith('cuff')) {
      target.lerp(bone('Middle_01_' + anchor.at(-1)).getWorldPosition(new T.Vector3()), .85)
    }
    return target
  }
  function follow(delta) {
    camera.position.add(delta)
    orbit.target.add(delta)
    orbit.update()
  }
  function reframe() {
    follow(focus().sub(orbit.target))
    draw()
  }
  function seek(next) {
    const prev = focus()
    value = T.MathUtils.clamp(next, start, end)
    slider.value = value
    action.paused = false
    mixer.setTime(value / 30)
    model.updateMatrixWorld(true)
    follow(focus().sub(prev))
    $('clock').textContent = 'Khung ' + Math.round(value) + ' / ' + end
    draw()
  }
  function stop() {
    cancelAnimationFrame(raf)
    raf = 0
    button.textContent = 'Phát'
  }
  function tick(now) {
    const delta = Math.min(.1, (now - last) / 1000)
    last = now
    const step = 30 * delta * Number($('speed').value) * ($('reverse').checked ? -1 : 1)
    seek(value + step)
    if (step > 0 && value >= end || step < 0 && value <= start) stop()
    else raf = requestAnimationFrame(tick)
  }
  function props() {
    const on = $('props').checked
    bone('KingThroneMesh').visible = on && select.value === 'Posture'
    for (const name of ['SwordMesh', 'ScabbardMesh']) bone(name).visible = on && select.value === 'Handle'
    draw()
  }
  function reset() {
    stop()
    ;[start, end] = clips[select.value]
    slider.min = start
    slider.max = end
    $('reverse').checked = false
    $('props').checked = true
    props()
    seek(start)
    frame()
  }
  $('reverse').onchange = () => { if (!raf && (value === start || value === end)) seek($('reverse').checked ? end : start) }
  $('props').onchange = props
  select.onchange = reset
  slider.oninput = () => { stop(); seek(Number(slider.value)) }
  button.onclick = () => {
    if (raf) return stop()
    if ($('reverse').checked ? value <= start : value >= end) seek($('reverse').checked ? end : start)
    button.textContent = 'Dừng'
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
  // The QA harness checks the actual skinned meshes after scrubbing.
  if (location.search === '?qa') window.motionQA = { model, seek, clips, action }
  return { reset, reframe }
}
