import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const $ = id => document.getElementById(id)
const output = document.querySelector('output')
const layers = {
  'knight_rider.figure': ['Kỵ sĩ', '#e5bd91'],
  'knight_rider.fabric': ['Giáp eo và vạt hông', '#94accd'],
  'knight_rider.sleeveL': ['Tay áo trái', '#79b9ab'],
  'knight_rider.sleeveR': ['Tay áo phải', '#89c4cc'],
  knight_spear: ['Giáo', '#d78a74'],
  knight_shield: ['Khiên', '#96a9a1'],
  horse: ['Ngựa', '#d7c8af'],
  seat: ['Yên', '#b07d68'],
  frameL: ['Bàn đạp trái', '#d9b35f'],
  frameR: ['Bàn đạp phải', '#eeac79'],
  strapL: ['Dây trái', '#7ebfa0'],
  strapR: ['Dây phải', '#76a8ba']
}
const names = Object.keys(layers)
const waist = [-1.3, 2.4, 46]
const offMount = names.filter(n => !n.startsWith('knight_rider.'))
const noWeapons = ['knight_spear', 'knight_shield']
const armorOnly = names.filter(n => n !== 'knight_rider.fabric')
const noShield = ['knight_shield']
// Same targets and framing as blender/tools/knight_review.py, in Blender mm.
const calf = [12.3, -5, 36.2]
const boot = [13.25, -5.91, 29.65]
const alone = names.filter(n => n !== 'knight_rider.figure')
const fit = names.filter(n => !['knight_rider.figure', 'frameL', 'frameR', 'strapL', 'strapR'].includes(n))
const stirrup = [13.49, -6.97, 29.7]
const views = {
  0: ['Chính diện', 0], 45: ['Chéo trái', 45], 90: ['Bên trái', 90],
  180: ['Phía sau', 180], 270: ['Bên phải', 270], 315: ['Chéo phải', 315],
  board: ['Góc chơi', 32, 42],
  below: ['Mặt đáy', 0, -82, [0, 0, 17], 72],
  spear: ['Tay nắm giáo', -42, 12, [-15.44, -4.51, 47.05], 22],
  handle: ['Tay nắm quai khiên', -12, 48, [10, -8.8, 54.5], 16],
  shield: ['Tay sau khiên', 88, 5, [13, -6.6, 51], 28, noShield],
  saddle: ['Hông và yên', 154, 8, [-1, 3.4, 45], 47, noShield],
  waist: ['Giáp eo · Trước', 0, 6, waist, 36, offMount],
  left: ['Vạt hông · Trái', 90, 1, waist, 36, noWeapons],
  right: ['Vạt hông · Phải', -90, 1, waist, 36, noWeapons],
  hip: ['Vạt sau · Trên yên', 180, 3, waist, 36, noWeapons],
  back: ['Vạt sau · Chéo', 132, 9, waist, 36, noWeapons],
  under: ['Giáp eo · Từ dưới', 15, -68, waist, 36, offMount],
  armor: ['Riêng giáp eo và vạt', -35, 30, waist, 33, armorOnly],
  lining: ['Mặt trong giáp', 170, -35, waist, 33, armorOnly],
  bare: ['Hông · Ẩn giáp', 180, 3, waist, 36, [...noWeapons, 'knight_rider.fabric']],
  opposite: ['Giáp chân · Phải', -90, 0, [-14.89, -5, 36.2], 20, alone],
  leg: ['Giáp chân · Trước', 0, 0, calf, 20, alone],
  greave: ['Giáp chân · Trái', 90, 0, calf, 20, alone],
  calf: ['Bắp chân · Sau', 180, 0, calf, 20, alone],
  knee: ['Chụp gối', 35, 14, [10.85, -4.31, 42.2], 11, alone],
  profile: ['Gối và bàn đạp · Trên ngựa', -90, 0, [-14.85, -4.61, 36.3], 21, noShield],
  bend: ['Nếp gập gối · Nghiêng', -73, 0, [-13.25, -3.61, 41.8], 12, alone],
  instep: ['Vòm bàn đạp · Trước', 0, 0, stirrup, 9, fit],
  arch: ['Vòm bàn đạp · Chéo', 29, 5, stirrup, 10, fit],
  step: ['Vòm bàn đạp · Bên', 81, -6, [13.49, -5.61, 29.7], 11, fit],
  rear: ['Vòm bàn đạp · Sau', 175, 0, stirrup, 9, fit],
  archOnly: ['Riêng bàn đạp và dây', 24, 8, stirrup, 9, names.filter(n => !['frameL', 'strapL'].includes(n))],
  boot: ['Giáp mu bàn chân', 52, 20, boot, 11, alone],
  heel: ['Gót và mắt cá', 116, -5, boot, 11, alone],
  outsole: ['Mặt đế', 0, -89, boot, 11, alone],
  legs: ['Hai chân · Ẩn bàn đạp', 0, 0, [-1.3, -4.61, 37.2], 40, offMount],
  footL: ['Chân trái', 90, -12, [-1, -5.61, 32.2], 26, noShield],
  footR: ['Chân phải', -90, -12, [-1, -5.61, 32.2], 26, noShield],
  sole: ['Dưới giày', -4, -28, [-1, -6.6, 28.2], 48, ['horse', 'seat', 'knight_shield']],
  tack: ['Yên và bàn đạp', 45, 18, [-1, -0.6, 35.2], 52, names.filter(n => n.startsWith('knight_') || n === 'horse')],
  rider: ['Riêng kỵ sĩ', 28, -15, [-1, 0, 54], 80, alone]
}

async function main() {
  const canvas = document.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const bytes = Uint8Array.fromBase64($('model').textContent)
  const { scene, animations, parser } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const runtime = $('faction')
  const variants = runtime && await parser.getDependencies('material')
  if (runtime) {
    views.face = ['Gương mặt', -18, 5, [-1, 0, 71], 33]
    views.mount = ['Đầu ngựa', 50, 9, [-1, -19, 48], 32]
    views.cuff = ['Lòng tay áo', -70, -28, [-12, 0, 54], 26, noShield]
    views.horse = ['Riêng ngựa', 85, 4, [-1, 0, 30], 68, names.filter(n => n !== 'horse')]
    views.jump = ['Toàn cảnh vượt rào', 95, 8, [0, -30, 45], 157]
    views.action = ['Toàn cảnh động tác', -38, 10, [0, 0, 48], 124]
  }
  const size = new T.Box3().setFromObject(scene, true).getSize(new T.Vector3()).multiplyScalar(1000)
  const mm = [size.x, size.z, size.y]
  $('stats').dataset.mm = JSON.stringify(mm)
  $('stats').textContent = 'Toàn khối  ·  ' + mm.map(n => n.toFixed(2).replace('.', ',')).join(' × ') + ' mm'
  const key = new T.DirectionalLight(0xffefdb, 2.35)
  key.position.set(-.105, .18, .16)
  key.target.position.y = .043
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  const extent = runtime ? .125 : .06
  key.shadow.camera = new T.OrthographicCamera(-extent, extent, extent, -extent, .08, .36)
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
  let framing = false
  const draw = () => { if (!framing) renderer.render(scene, camera) }
  orbit.addEventListener('change', draw)
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    const span = views[$('view').value][4] ?? 100
    const unit = span * .0005 / Math.min(w, h)
    camera.left = -w * unit
    camera.right = w * unit
    camera.bottom = -h * unit
    camera.top = h * unit
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    draw()
  }

  // GLTFLoader removes dots in node.name, but keeps the original in userData.
  const meshes = new Map()
  scene.traverse(m => { if (m.isMesh) meshes.set(m.userData.name, m) })
  const all = $('all'), colors = $('colors'), view = $('view')
  function applyLayers() {
    const visible = names.filter(name => $(name).checked)
    all.checked = visible.length === names.length
    all.indeterminate = visible.length > 0 && !all.checked
    $('count').textContent = visible.length + ' / ' + names.length
    $('layers').classList.toggle('tinted', colors.checked)
    $('layers').dataset.visible = visible.join(',')
    for (const [name, mesh] of meshes) {
      mesh.visible = $(name).checked
      if (runtime) {
        const source = variants[runtime.selectedIndex]
        mesh.material.color.copy(source.color)
        if (colors.checked) mesh.material.color.set(layers[name][1])
        mesh.material.normalScale.setScalar($('relief').checked ? 1 : 0)
        mesh.material.wireframe = $('wire').checked
      } else mesh.material.color.set(colors.checked ? layers[name][1] : '#e5cbaa')
    }
    renderer.shadowMap.needsUpdate = true
    draw()
  }
  for (const [name, [label, color]] of Object.entries(layers)) {
    const mesh = meshes.get(name)
    mesh.material = mesh.material.clone()
    if (runtime) mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    const row = document.createElement('label')
    row.style.setProperty('--tint', color)
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.id = name
    box.onchange = applyLayers
    row.append(box, label)
    $('layers').append(row)
  }
  all.onchange = () => {
    for (const name of names) $(name).checked = all.checked
    applyLayers()
  }
  colors.onchange = applyLayers
  for (const [key, [label]] of Object.entries(views)) view.add(new Option(label, key))
  function frame() {
    const [, yaw, pitch = 0, [x, y, z] = [0, 0, 43], , omit = []] = views[view.value]
    for (const name of names) $(name).checked = !omit.includes(name)
    orbit.target.set(x, z, -y).multiplyScalar(.001)
    camera.position.setFromSphericalCoords(.25, T.MathUtils.degToRad(90 - pitch), T.MathUtils.degToRad(yaw)).add(orbit.target)
    camera.zoom = 1
    framing = true
    orbit.update()
    applyLayers()
    framing = false
    resize()
  }
  view.onchange = frame
  $('reset').onclick = () => {
    colors.checked = false
    view.value = '45'
    frame()
  }
  for (const el of [view, $('reset'), all, colors]) el.disabled = false
  if (runtime) {
    runtime.onchange = $('relief').onchange = $('wire').onchange = applyLayers
    const mixer = new T.AnimationMixer(scene)
    const clip = $('clip'), slider = $('pose')
    for (const anim of animations) clip.add(new Option(anim.name))
    let action, time = 0, last, raf
    function show(f) {
      time = f
      action.reset().play()
      mixer.setTime(f / 30)
      slider.value = f
      $('number').textContent = 'F' + slider.value + ' / ' + slider.max
      renderer.shadowMap.needsUpdate = true
      draw()
    }
    function stop() {
      cancelAnimationFrame(raf)
      raf = 0
      $('play').textContent = 'Phát'
    }
    function tick(now) {
      const end = Number(slider.max)
      const delta = (now - last) * .03 * Number($('speed').value)
      last = now
      show(((time + delta) % end + end) % end)
      raf = requestAnimationFrame(tick)
    }
    $('play').onclick = () => {
      if (raf) return stop()
      $('play').textContent = 'Dừng'
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    slider.oninput = () => { stop(); show(Number(slider.value)) }
    clip.onchange = () => {
      stop()
      mixer.stopAllAction()
      const anim = animations[clip.selectedIndex]
      action = mixer.clipAction(anim).setLoop(T.LoopOnce, 1)
      action.clampWhenFinished = true
      slider.max = Math.round(anim.duration * 30)
      show(0)
      view.value = clip.selectedIndex === 2 ? 'jump' : 'action'
      frame()
    }
    $('reset').addEventListener('click', () => {
      runtime.selectedIndex = clip.selectedIndex = 0
      $('wire').checked = false
      $('relief').checked = true
      $('speed').value = '1'
      clip.onchange()
      view.value = '45'
      frame()
    })
    $('stats').textContent = [...meshes.values()].reduce((s,m) => s + m.geometry.index.count / 3, 0).toLocaleString('vi') + ' tam giác · 42 xương · 30 Hz'
  } else if ($('pose')) {
    views.horse = ['Riêng ngựa', 85, 4, [-1, 0, 30], 68, names.filter(n => n !== 'horse')]
    views.knees = ['Móng và khớp chân', -50, 3, [-1, 0, 13.5], 52, views.horse[5]]
    views.cuff = ['Khuỷu tay và cổ tay', -70, -28, [-12, 0, 54], 26, noShield]
    for (const id of ['horse', 'knees', 'cuff']) view.add(new Option(views[id][0], id))
    const mixer = new T.AnimationMixer(scene)
    const action = mixer.clipAction(animations[0]).setLoop(T.LoopOnce, 1)
    action.clampWhenFinished = true
    const helper = new T.SkeletonHelper(scene.getObjectByName('KnightRoot'))
    helper.material.depthTest = false
    helper.renderOrder = 10
    helper.visible = false
    scene.add(helper)
    $('bones').onchange = () => { helper.visible = $('bones').checked; draw() }
    let time = 0, last = 0, raf = 0
    const show = seconds => {
      time = seconds
      action.reset().play()
      mixer.setTime(time + 1 / 30)
      $('pose').value = 1 + Math.round(time * 30)
      $('number').textContent = 'F' + $('pose').value
      renderer.shadowMap.needsUpdate = true
      draw()
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
      $('play').textContent = 'Phát'
    }
    function tick(now) {
      const delta = Math.max(0, now - last) * Number($('speed').value) / 1000
      last = now
      show((time + delta) % 3)
      raf = requestAnimationFrame(tick)
    }
    $('play').onclick = () => {
      if (raf) return stop()
      $('play').textContent = 'Dừng'
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    $('pose').oninput = () => { stop(); show(($('pose').value - 1) / 30) }
    for (const button of document.querySelectorAll('[data-frame]')) {
      button.onclick = () => { stop(); show((Number(button.dataset.frame) - 1) / 30) }
    }
    $('reset').addEventListener('click', () => {
      stop()
      helper.visible = $('bones').checked = false
      $('speed').value = '1'
      show(0)
    })
  }
  $('reset').click()
  window.addEventListener('resize', resize)
  output.textContent = ''
  document.body.dataset.ready = 'knight'
}
main().catch(error => {
  output.textContent = 'Không mở được mô hình.'
  console.error(error)
})
