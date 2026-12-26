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
const waist = [-2.24, 3, 43]
const offMount = names.filter(n => !n.startsWith('knight_rider.'))
const noWeapons = ['knight_spear', 'knight_shield']
const armorOnly = names.filter(n => n !== 'knight_rider.fabric')
const noShield = ['knight_shield']
// Same targets and framing as blender/tools/knight_review.py, in Blender mm.
const calf = [11.35, -4.4, 33]
const boot = [12.3, -5.3, 26.45]
const alone = names.filter(n => n !== 'knight_rider.figure')
const fit = names.filter(n => !['knight_rider.figure', 'frameL', 'frameR', 'strapL', 'strapR'].includes(n))
const stirrup = [12.54, -6.36, 26.5]
const views = {
  0: ['Chính diện', 0], 45: ['Chéo trái', 45], 90: ['Bên trái', 90],
  180: ['Phía sau', 180], 270: ['Bên phải', 270], 315: ['Chéo phải', 315],
  board: ['Góc chơi', 32, 42],
  below: ['Mặt đáy', 0, -82, [0, 0, 17], 72],
  spear: ['Tay nắm giáo', -42, 12, [-13, -8, 53], 22],
  handle: ['Tay nắm quai khiên', -12, 48, [11, -8, 53], 16],
  shield: ['Tay sau khiên', 88, 5, [12, -6, 49], 28, noShield],
  saddle: ['Hông và yên', 154, 8, [-2, 4, 42], 47, noShield],
  waist: ['Giáp eo · Trước', 0, 6, waist, 36, offMount],
  left: ['Vạt hông · Trái', 90, 1, waist, 36, noWeapons],
  right: ['Vạt hông · Phải', -90, 1, waist, 36, noWeapons],
  hip: ['Vạt sau · Trên yên', 180, 3, waist, 36, noWeapons],
  back: ['Vạt sau · Chéo', 132, 9, waist, 36, noWeapons],
  under: ['Giáp eo · Từ dưới', 15, -68, waist, 36, offMount],
  armor: ['Riêng giáp eo và vạt', -35, 30, waist, 33, armorOnly],
  lining: ['Mặt trong giáp', 170, -35, waist, 33, armorOnly],
  bare: ['Hông · Ẩn giáp', 180, 3, waist, 36, [...noWeapons, 'knight_rider.fabric']],
  opposite: ['Giáp chân · Phải', -90, 0, [-15.84, -4.4, 33], 20, alone],
  leg: ['Giáp chân · Trước', 0, 0, calf, 20, alone],
  greave: ['Giáp chân · Trái', 90, 0, calf, 20, alone],
  calf: ['Bắp chân · Sau', 180, 0, calf, 20, alone],
  knee: ['Chụp gối', 35, 14, [9.9, -3.7, 39], 11, alone],
  profile: ['Gối và bàn đạp · Trên ngựa', -90, 0, [-15.8, -4, 33.1], 21, noShield],
  bend: ['Nếp gập gối · Nghiêng', -73, 0, [-14.2, -3, 38.6], 12, alone],
  instep: ['Vòm bàn đạp · Trước', 0, 0, stirrup, 9, fit],
  arch: ['Vòm bàn đạp · Chéo', 29, 5, stirrup, 10, fit],
  step: ['Vòm bàn đạp · Bên', 81, -6, [12.54, -5, 26.5], 11, fit],
  rear: ['Vòm bàn đạp · Sau', 175, 0, stirrup, 9, fit],
  archOnly: ['Riêng bàn đạp và dây', 24, 8, stirrup, 9, names.filter(n => !['frameL', 'strapL'].includes(n))],
  boot: ['Giáp mu bàn chân', 52, 20, boot, 11, alone],
  heel: ['Gót và mắt cá', 116, -5, boot, 11, alone],
  outsole: ['Mặt đế', 0, -89, boot, 11, alone],
  legs: ['Hai chân · Ẩn bàn đạp', 0, 0, [-2.24, -4, 34], 40, offMount],
  footL: ['Chân trái', 90, -12, [-2, -5, 29], 26, noShield],
  footR: ['Chân phải', -90, -12, [-2, -5, 29], 26, noShield],
  sole: ['Dưới giày', -4, -28, [-2, -6, 25], 48, ['horse', 'seat', 'knight_shield']],
  tack: ['Yên và bàn đạp', 45, 18, [-2, 0, 32], 52, names.filter(n => n.startsWith('knight_') || n === 'horse')],
  rider: ['Riêng kỵ sĩ', 28, -15, [-2, 0, 54], 80, alone]
}

async function main() {
  const canvas = document.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const bytes = Uint8Array.fromBase64($('model').textContent)
  const { scene } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const size = new T.Box3().setFromObject(scene, true).getSize(new T.Vector3()).multiplyScalar(1000)
  const mm = [size.x, size.z, size.y]
  $('stats').dataset.mm = JSON.stringify(mm)
  $('stats').textContent = 'Toàn khối  ·  ' + mm.map(n => n.toFixed(2).replace('.', ',')).join(' × ') + ' mm'
  const key = new T.DirectionalLight(0xffefdb, 2.35)
  key.position.set(-.105, .18, .16)
  key.target.position.y = .043
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera = new T.OrthographicCamera(-.06, .06, .06, -.06, .08, .36)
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
  const meshes = new Map(scene.getObjectByName('KnightRoot').children.map(m => [m.userData.name, m]))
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
      mesh.material.color.set(colors.checked ? layers[name][1] : '#e5cbaa')
    }
    renderer.shadowMap.needsUpdate = true
    draw()
  }
  for (const [name, [label, color]] of Object.entries(layers)) {
    const mesh = meshes.get(name)
    mesh.material = mesh.material.clone()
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
  $('reset').click()
  window.addEventListener('resize', resize)
  output.textContent = ''
  document.body.dataset.ready = 'knight'
}
main().catch(error => {
  output.textContent = 'Không mở được mô hình.'
  console.error(error)
})
