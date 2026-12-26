import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const $ = (id) => document.getElementById(id)
const labels = ['Cào đất', 'Chồm', 'Vượt rào', 'Quay và đá hậu', 'Giáng móng', 'Hất bờm']
const layers = {
  horse: 'Ngựa',
  'knight_rider.figure': 'Kỵ sĩ',
  'knight_rider.fabric': 'Giáp eo',
  'knight_rider.sleeveL': 'Tay áo trái',
  'knight_rider.sleeveR': 'Tay áo phải',
  knight_spear: 'Giáo',
  knight_shield: 'Khiên',
  seat: 'Yên',
  frameL: 'Bàn đạp trái',
  frameR: 'Bàn đạp phải',
  strapL: 'Dây trái',
  strapR: 'Dây phải'
}
const views = {
  0: ['Trước', 0, 4],
  45: ['Chéo trái', 45, 12],
  90: ['Trái', 90, 4],
  180: ['Sau', 180, 5],
  270: ['Phải', 270, 4],
  315: ['Chéo phải', 315, 12],
  board: ['Bàn cờ', 35, 42],
  profile: ['Cận · Nghiêng phải', -90, 4, 'Spine', 58, 9],
  front: ['Cận · Hai khuỷu', 0, 13, 'Spine', 53, 9],
  elbows: ['Cận · Sau vai', 180, 10, 'Spine', 53, 9],
  sweep: ['Cận · Chéo phải', -47, 15, 'Spine', 57, 9],
  flank: ['Cận · Nghiêng trái', 90, 6, 'Spine', 58, 9],
  feet: ['Bốn móng', 85, 2, 'HorseBody', 75, -12],
  seat: ['Hông và yên', 145, 10, 'Pelvis', 46],
  sole: ['Dưới bàn đạp', -10, -32, 'Saddle', 56, -12],
  grip: ['Tay giáo', -50, 8, 'Spear', 27],
  shield: ['Quai khiên', -22, 46, 'Shield', 28],
  under: ['Đáy', 0, -80, 'Saddle', 80]
}
async function open(id) {
  const bytes = Uint8Array.fromBase64($(id).textContent)
  const { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const mixer = new T.AnimationMixer(scene)
  const clips = new Map(animations.map((c) => [c.name, mixer.clipAction(c).setLoop(T.LoopOnce, 1)]))
  scene.traverse((m) => {
    if (!m.isMesh) return
    m.frustumCulled = false
    m.material = new T.MeshStandardMaterial({ roughness: 0.76, color: id === 'model' ? 0xe6cba4 : 0xc2d5d6 })
    m.castShadow = true
  })
  const stage = new T.Scene()
  stage.add(scene)
  const key = new T.DirectionalLight(0xfff4dc, 2.4)
  key.position.set(-0.09, 0.17, 0.11)
  key.castShadow = true
  key.shadow.camera = new T.OrthographicCamera(-0.13, 0.13, 0.13, -0.13, 0.005, 0.5)
  key.shadow.normalBias = 0.0001
  key.shadow.mapSize.set(1024, 1024)
  const edge = new T.DirectionalLight(0xffebcd, 2)
  edge.position.set(2, 1, -2)
  stage.add(key, edge, new T.HemisphereLight(0xeafaff, 0xb9aea3, 1.65))
  const plane = new T.Mesh(new T.PlaneGeometry(0.36, 0.36), new T.ShadowMaterial({ opacity: 0.5 }))
  plane.rotation.x = -Math.PI / 2
  plane.receiveShadow = true
  const grid = new T.GridHelper(0.36, 24, 0x7c9293, 0x627a7b)
  grid.material.transparent = true
  grid.material.opacity = 0.33
  stage.add(grid, plane)
  const helper = new T.SkeletonHelper(scene)
  helper.material.depthTest = false
  helper.renderOrder = 10
  stage.add(helper)
  let current
  function sample(name, frame) {
    const action = clips.get(name)
    if (action !== current) {
      current?.stop()
      current = action
      action.clampWhenFinished = true
      action.reset().play()
      action.paused = true
    }
    action.time = frame / 30
    mixer.update(0)
    stage.updateMatrixWorld(true)
  }
  return { stage, scene, sample, clips, helper }
}

async function main() {
  const canvas = document.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const [mounted, source] = await Promise.all(['model', 'horseRef'].map(open))
  source.scene.scale.setScalar(0.026)
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 0.9)
  const orbit = new OrbitControls(camera, canvas)
  const meta = JSON.parse($('motion').textContent)
  const rail = new T.Mesh(
    new T.BoxGeometry(0.046, 0.002, 0.002),
    new T.MeshStandardMaterial({ color: 0xe1ab6e })
  )
  rail.position.set(0, 0.009, 0.03)
  mounted.stage.add(rail)
  for (const side of [-1, 1]) {
    const post = new T.Mesh(new T.BoxGeometry(0.002, 0.012, 0.002), rail.material)
    post.position.set(0.021 * side, -0.003, 0)
    rail.add(post)
  }
  const meshes = []
  mounted.scene.traverse((m) => {
    if (m.isSkinnedMesh) meshes.push(m)
  })
  const boxes = meshes.map((m) => {
    const label = document.createElement('label')
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.checked = true
    box.onchange = applyLayers
    label.append(box, layers[m.userData.name])
    $('layers').append(label)
    return box
  })
  function applyLayers() {
    meshes.forEach((m, i) => {
      m.visible = boxes[i].checked
      m.material.color.set($('colors').checked ? new T.Color().setHSL((i * 0.61) % 1, 0.32, 0.59) : 0xe6cba4)
    })
    const count = boxes.filter((b) => b.checked).length
    $('count').textContent = count + ' / ' + boxes.length
    $('all').checked = count === boxes.length
    $('all').indeterminate = count > 0 && count < boxes.length
    draw()
  }
  $('all').onchange = () => {
    boxes.forEach((box) => {
      box.checked = $('all').checked
    })
    applyLayers()
  }
  $('colors').onchange = applyLayers
  for (const [i, name] of Object.keys(meta.clips).entries()) {
    $('clip').add(new Option(name + ' · ' + labels[i], name))
  }
  for (const [id, [label]] of Object.entries(views)) $('view').add(new Option(label, id))
  let frame = 0,
    lastHeading = 0,
    last = 0,
    playing = false,
    prev = 0,
    pan = new T.Vector3()
  const centre = new T.Vector3()
  function draw() {
    const split = $('compare').checked
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    const w = split ? Math.floor(width / 2) : width
    const [, , , joint, span, dy] = views[$('view').value]
    const jump = $('clip').value === 'K03_Fence_Jump'
    const unit = ((span ?? (jump ? 174 : 124)) * 0.0005) / Math.min(w, height)
    camera.left = -w * unit
    camera.right = w * unit
    camera.top = height * unit
    camera.bottom = -height * unit
    camera.updateProjectionMatrix()
    const centreNow = joint
      ? mounted.scene.getObjectByName(joint).getWorldPosition(new T.Vector3())
      : new T.Vector3(0, 0.046, jump ? 0.03 : 0)
    centreNow.y += (dy ?? 0) / 1000
    pan.subVectors(centreNow, centre)
    camera.position.add(pan)
    orbit.target.add(pan)
    centre.copy(centreNow)
    renderer.setScissorTest(true)
    for (const [i, model] of (split ? [mounted, source] : [mounted]).entries()) {
      model.helper.visible = $('bones').checked
      renderer.setViewport(i * w, 0, w, height)
      renderer.setScissor(i * w, 0, w, height)
      renderer.render(model.stage, camera)
    }
    $('refLabel').hidden = !split
    $('leftLabel').hidden = !split
  }
  function view() {
    const [, yaw, pitch] = views[$('view').value]
    const root = mounted.scene.getObjectByName('KnightRoot')
    const direction = new T.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))
    const turn = views[$('view').value][3] ? Math.atan2(direction.x, direction.z) : 0
    lastHeading = turn
    const a = (yaw * Math.PI) / 180 + turn,
      b = (pitch * Math.PI) / 180
    camera.zoom = 1
    camera.position
      .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
      .multiplyScalar(0.28)
      .add(centre)
    orbit.target.copy(centre)
    orbit.update()
    stats()
    draw()
  }
  function stats() {
    if (views[$('view').value][3] === 'Spine') {
      const point = (name) => mounted.scene.getObjectByName(name).getWorldPosition(new T.Vector3())
      const elbows = point('Forearm_L').distanceTo(point('Forearm_R')) * 1000
      const trunk = point('Neck').sub(point('Spine'))
      const forward = new T.Vector3(Math.sin(lastHeading), 0, Math.cos(lastHeading))
      const angle = (Math.atan2(trunk.dot(forward), trunk.y) * 180) / Math.PI
      $('stats').textContent = `Hai khuỷu ${elbows.toFixed(1)} mm · Góc thân ${angle.toFixed(1)}° (+ về trước)`
    } else {
      $('stats').textContent = rail.visible
        ? 'Rào 10 mm · Tiến 60 mm'
        : $('clip').value === 'K04_Kick' && frame < meta.turn
          ? 'Bước mẫu tại chỗ · Mã quay 180°'
          : '30 khung/giây'
    }
  }
  function seek(t) {
    frame = Math.max(0, Math.min(last, t))
    const name = $('clip').value
    const [clip, start] = meta.clips[name]
    const turn = clip === 'Kick' && frame < meta.turn
    const sourceFrame = turn ? 34 + (95 * frame) / meta.turn : frame + start - (clip === 'Kick' ? meta.turn : 0)
    mounted.sample(name, frame)
    source.scene.position.z = clip === 'Fence_Jump' ? 0.03 : 0
    // Follow the non-uniform turn, including the change of direction.
    const root = mounted.scene.getObjectByName('KnightRoot')
    const side = new T.Vector3(1, 0, 0).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))
    source.scene.rotation.y = clip === 'Kick' ? Math.atan2(-side.z, side.x) : 0
    if (views[$('view').value][3] === 'Spine') {
      const heading = Math.atan2(-side.z, side.x)
      camera.position.sub(centre).applyAxisAngle(new T.Vector3(0, 1, 0), heading - lastHeading).add(centre)
      camera.lookAt(centre)
      lastHeading = heading
    }
    source.sample(turn ? 'Turn_Left' : clip, sourceFrame)
    $('pose').value = frame
    $('number').textContent = 'F' + frame.toFixed(1) + ' / ' + last
    $('refLabel').textContent = 'Mẫu · ' + (turn ? 'Turn_Left' : clip) + ' · F' + sourceFrame.toFixed(1)
    rail.visible = clip === 'Fence_Jump'
    stats()
    draw()
  }
  function play(value) {
    playing = value
    $('play').textContent = playing ? 'Tạm dừng' : 'Phát'
    prev = performance.now()
  }
  function choose() {
    $('loop').checked = !['K03_Fence_Jump', 'K04_Kick', 'K05_Rear'].includes($('clip').value)
    last = Math.round(mounted.clips.get($('clip').value).getClip().duration * 30)
    $('pose').max = last
    seek(0)
    view()
  }
  $('play').onclick = () => {
    if (!playing && frame === last && +$('speed').value > 0) seek(0)
    if (!playing && frame === 0 && +$('speed').value < 0) seek(last)
    play(!playing)
  }
  $('pose').oninput = () => {
    play(false)
    seek(+$('pose').value)
  }
  $('clip').onchange = () => {
    choose()
    if (+$('speed').value < 0) seek(last)
  }
  $('view').onchange = () => {
    if (views[$('view').value][3]) $('compare').checked = false
    view()
  }
  $('compare').onchange = () => {
    if ($('compare').checked && views[$('view').value][3]) {
      $('view').value = '315'
      view()
    }
    draw()
  }
  $('bones').onchange = draw
  $('reset').onclick = () => {
    play(false)
    $('view').value = '315'
    $('all').checked = true
    $('colors').checked = $('bones').checked = false
    $('all').onchange()
    choose()
  }
  orbit.addEventListener('change', draw)
  function resize() {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    draw()
  }
  $('view').value = '90'
  resize()
  new ResizeObserver(resize).observe(canvas)
  choose()
  applyLayers()
  function tick(now) {
    // The first frame timestamp can predate a click during the same repaint.
    if (playing && now > prev) {
      const next = frame + (now - prev) * 0.03 * Number($('speed').value)
      if (next > last || next < 0) {
        if ($('loop').checked) seek(next > last ? 0 : last)
        else {
          seek(next)
          play(false)
        }
      } else seek(next)
      prev = now
    }
    requestAnimationFrame(tick)
  }
  document.querySelectorAll('[disabled]').forEach((e) => {
    e.disabled = false
  })
  document.querySelector('output').hidden = true
  document.body.dataset.ready = 'mounted'
  requestAnimationFrame(tick)
}
main().catch((e) => {
  document.querySelector('output').textContent = 'Không mở được dữ liệu chuyển động.'
  console.error(e)
})
