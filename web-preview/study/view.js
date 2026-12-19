import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const $ = id => document.getElementById(id)
const { report, models } = JSON.parse($('data').textContent)
const labels = {
  horizontal: 'Dang ngang', diagonal: 'Hạ tay 40°', stand: 'Đứng hạ tay',
  raise: 'Giơ tay', elbow: 'Gập khuỷu 100°', wrist: 'Gập cổ tay',
  extend: 'Duỗi cổ tay', twist: 'Xoay cổ tay', roll: 'Xoay cánh tay', flex: 'Gập nhẹ', seat: 'Ngồi thử'
}
const canvas = document.querySelector('canvas')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setScissorTest(true)
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .001, 2)
const controls = new OrbitControls(camera, canvas)
controls.minZoom = .65
controls.maxZoom = 7
const panes = []
const markerMaterial = new THREE.PointsMaterial({
  color: 0xff5237, size: 4, sizeAttenuation: false, depthTest: false, transparent: true
})

async function load(key) {
  const bytes = Uint8Array.from(atob(models[key]), c => c.charCodeAt(0))
  const { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const mixer = new THREE.AnimationMixer(scene)
  mixer.clipAction(animations[0]).setLoop(THREE.LoopOnce, 1).play().clampWhenFinished = true
  const meshes = []
  scene.traverse(obj => {
    if (!obj.isSkinnedMesh) return
    meshes.push(obj)
    obj.frustumCulled = false
    obj.material.color.set(0xe7cfa8)
    obj.material.roughness = .8
    obj.material.metalness = 0
  })
  const keyLight = new THREE.DirectionalLight(0xffedd4, 2.4)
  const rim = new THREE.DirectionalLight(0xffe7c1, 2)
  keyLight.position.set(-2, 3, 4)
  rim.position.set(1, 2, -2)
  const markers = new THREE.Points(new THREE.BufferGeometry(), markerMaterial)
  markers.frustumCulled = false
  scene.add(keyLight, rim, new THREE.HemisphereLight(0xedf7ff, 0xb1a597, 1.45), markers)
  return { key, scene, meshes, mixer, markers, rows: report.candidates[key] }
}

function render() {
  const w = canvas.clientWidth / 2, h = canvas.clientHeight
  panes.forEach(({ scene }, i) => {
    renderer.setScissor(i * w, 0, w, h)
    renderer.setViewport(i * w, 0, w, h)
    renderer.render(scene, camera)
  })
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight
  renderer.setSize(w, h, false)
  const aspect = w / (2 * h)
  camera.top = .060 / Math.min(1, aspect)
  camera.bottom = -camera.top
  camera.right = camera.top * aspect
  camera.left = -camera.right
  camera.updateProjectionMatrix()
  render()
}

function reset() {
  const angle = THREE.MathUtils.degToRad(Number($('view').value))
  camera.position.set(.25 * Math.sin(angle), .051, .25 * Math.cos(angle))
  camera.zoom = closeUp() ? 2.05 : 1
  camera.updateProjectionMatrix()
  controls.target.set(0, .051, 0)
  controls.update()
  render()
}

const closeUp = () => $('detail').getAttribute('aria-pressed') === 'true'

function pose() {
  const step = Number($('step').value)
  const test = $('test').value
  const clothed = $('clothes').checked
  $('progress').textContent = step + ' / ' + $('step').max
  for (const { key, meshes, mixer, rows, markers } of panes) {
    const row = test === 'bind' && key === 'A'
      ? rows.find(r => r.test === 'diagonal' && r.step === report.steps)
      : !step ? rows[0] : rows.find(r => r.test === test && r.step === step)
    mixer.setTime(row.frame / 30)
    for (const mesh of meshes) mesh.visible = clothed || mesh.name === 'Body'
    if (closeUp() && key === 'T') {
      const height = (row.boundsMm.Body[1][2] - 36) / 1000
      camera.position.y += height - controls.target.y
      controls.target.y = height
      controls.update()
    }
    const points = []
    for (const part of Object.keys(row.intersections)) {
      if (!clothed && part !== 'Body') continue
      for (const [x, y, z] of row.markersMm[part]) points.push(x / 1000, z / 1000, -y / 1000)
    }
    markers.geometry.dispose()
    markers.geometry = new THREE.BufferGeometry()
    markers.geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    markers.visible = $('dots').checked && points.length > 0
  }
  render()
}

let timer
function pause() {
  clearInterval(timer)
  timer = undefined
  $('play').textContent = 'Phát'
}

function select() {
  pause()
  const single = ['horizontal', 'bind'].includes($('test').value)
  $('progress').hidden = $('step').hidden = single
  $('step').max = single ? 0 : report.steps
  $('step').value = $('step').max
  $('play').hidden = $('speed').hidden = single
  pose()
}

function checkBounds() {
  let maxError = 0
  for (const { meshes, mixer, rows, scene } of panes) {
    if (meshes.length !== 4) throw Error('Thiếu lớp hình học')
    for (const row of rows) {
      mixer.setTime(row.frame / 30)
      scene.updateMatrixWorld(true)
      for (const mesh of meshes) {
        const box = new THREE.Box3().setFromObject(mesh, true)
        const [lo, hi] = row.boundsMm[mesh.name]
        const expected = [lo[0], lo[2], -hi[1], hi[0], hi[2], -lo[1]]
        const actual = [...box.min.toArray(), ...box.max.toArray()]
        actual.forEach((v, i) => { maxError = Math.max(maxError, Math.abs(1000 * v - expected[i])) })
      }
    }
  }
  document.body.dataset.errorMm = maxError
}

async function start() {
  panes.push(...await Promise.all(['T', 'A'].map(load)))
  if (location.hash === '#qa') checkBounds()
  $('test').add(new Option('Hai tư thế gốc', 'bind'))
  for (const id of Object.keys(report.loads)) $('test').add(new Option(labels[id], id))
  $('test').onchange = select
  $('view').onchange = () => { reset(); pose() }
  $('detail').onclick = () => {
    $('detail').setAttribute('aria-pressed', String(!closeUp()))
    $('detail').textContent = closeUp() ? 'Toàn thân' : 'Cận vai'
    reset()
    pose()
  }
  $('reset').onclick = () => {
    $('view').value = '0'
    if (closeUp()) $('detail').click()
    else reset()
  }
  $('clothes').onchange = $('dots').onchange = pose
  $('step').oninput = () => { pause(); pose() }
  $('speed').onchange = pause
  $('play').onclick = () => {
    if (timer) return pause()
    let dir = 1
    $('play').textContent = 'Dừng'
    timer = setInterval(() => {
      const current = Number($('step').value)
      if (current === report.steps) dir = -1
      if (!current) dir = 1
      $('step').value = current + dir
      pose()
    }, 140 / Number($('speed').value))
  }
  controls.addEventListener('change', render)
  window.addEventListener('resize', resize)
  reset()
  resize()
  select()
  $('note').textContent = 'Kéo để xoay · Cuộn để phóng · Chuột phải để dịch. Chọn Cận vai để xem đường ráp áo khi hạ tay. Vùng giao đánh dấu tâm các mặt liên quan, kể cả mặt bị che. Phát lần lượt các mức thử.'
  document.body.dataset.ready = 'true'
}
start().catch(error => {
  $('note').textContent = 'Không thể nạp bản thử. ' + error.message
  console.error(error)
})
