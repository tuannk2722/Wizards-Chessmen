import { player } from './king-motion.js'
import { attachRig } from './king-rig.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const $ = id => document.getElementById(id)
const asset = $('asset'), view = $('view'), clothes = $('clothes')
const output = document.querySelector('output')
const lap = $('lap-data') && JSON.parse($('lap-data').textContent)
const layers = {
  ...lap?.props,
  Body: ['Cơ thể', 0xe6c39d], Crown: ['Vương miện', 0xeac071], HairBeard: ['Tóc và râu', 0xb78b67],
  Tunic: ['Áo thân', 0x98a7c2], Belt: ['Đai', 0xc68d78], Sleeve_L: ['Tay áo trái', 0x84c6ab],
  Sleeve_R: ['Tay áo phải', 0x84c6ab], Robe: ['Tà dưới', 0x97bdcf], Cloak: ['Áo choàng', 0x8c92b4]
}
const clothing = ['Tunic', 'Belt', 'Sleeve_L', 'Sleeve_R', 'Robe', 'Cloak']
const angles = ['Trước', 'Trước trái', 'Trái', 'Sau trái', 'Sau', 'Sau phải', 'Phải', 'Trước phải']
// Match audit_king.py in Blender millimetres. Convert to glTF only in frame().
const details = {
  face: ['Mặt và râu', 0, [0, 0, 94], 40],
  head: ['Vương miện', 45, [0, 0, 98], 38, 1.8],
  torso: ['Vai và thân', 0, [0, 2, 76], 53, .08],
  back: ['Lưng', 180, [0, 2, 76], 53, .08],
  hip: ['Hông', 40, [0, 2, 57], 33, -.35],
  knee: ['Đầu gối', 85, [5, 1, 32], 28],
  shoes: ['Giày', 40, [0, 0, 7], 30, -.25],
  hem: ['Dưới gấu áo', 20, [0, 2, 12], 46, -1.6],
  bottom: ['Đáy', 0, [0, 2, 4], 76, -50]
}
for (const [id, side, s] of [['L', 'trái', 1], ['R', 'phải', -1]]) {
  details['arm' + id] = ['Cánh tay ' + side, 20*s, [20*s, 1, 69], 42, -.2]
  details['pit' + id] = ['Nách ' + side, 40*s, [12*s, 2, 80], 24, -1.3]
  details['hand' + id] = ['Mu tay ' + side, 90*s, [29*s, -1, 53], 15, -.28]
  details['palm' + id] = ['Lòng tay ' + side, -65*s, [29*s, -1, 53], 15, -.28]
  details['cuff' + id] = ['Ống tay ' + side, 66*s, [26*s, 0, 57], 21, -1.6]
}

async function main() {
  const canvas = document.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .001, .8)
  const orbit = new OrbitControls(camera, canvas)
  const key = new T.DirectionalLight(0xfff1de, 2.35)
  key.position.set(-2, 3, 4)
  const rim = new T.DirectionalLight(0xffeacd, 1.8)
  rim.position.set(3, 1, -3)
  const under = new T.DirectionalLight(0xffe8cc, .65)
  under.position.set(0, -4, 1)
  scene.add(key, rim, under, new T.HemisphereLight(0xeaf7ff, 0xa1978b, lap ? .98 : 1.5))
  if (lap) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    key.castShadow = true
    key.position.set(-.08, .18, .12)
    key.target.position.set(0, .04, .014)
    scene.add(key.target)
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera = new T.OrthographicCamera(-.06, .06, .06, -.06, .08, .31)
    key.shadow.normalBias = .0001
    key.shadow.bias = -.00032
    key.shadow.radius = .95
  }
  let framing = false
  const draw = () => { if (!framing) renderer.render(scene, camera) }
  orbit.addEventListener('change', draw)
  let model, poses, span, resetRig, playback
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    const unit = span * .0005 / Math.min(w, h)
    camera.left = -w * unit
    camera.right = w * unit
    camera.bottom = -h * unit
    camera.top = h * unit
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    draw()
  }
  function frame() {
    const [, angle, [x, y, z], size, elevation = 0] = poses[view.value]
    const a = T.MathUtils.degToRad(angle)
    span = size
    orbit.target.set(x, z, -y).multiplyScalar(.001)
    camera.position.set(Math.sin(a), elevation, Math.cos(a)).setLength(.25).add(orbit.target)
    camera.zoom = 1
    framing = true
    orbit.update()
    framing = false
    playback?.reframe()
    resize()
  }

  const colors = new Map()
  function applyLayers(render = true) {
    const count = clothing.filter(name => $(name).checked).length
    clothes.checked = count > 0
    clothes.indeterminate = count > 0 && count < clothing.length
    for (const [name, [, color]] of Object.entries(layers)) {
      const node = model.getObjectByName(name)
      node.visible = $(name).checked
      if ($('colors').checked) node.material.color.set(color)
      else node.material.color.copy(colors.get(name))
    }
    $('layers').dataset.visible = Object.keys(layers).filter(n => model.getObjectByName(n).visible).join(',')
    if (render) draw()
  }
  for (const [name, [label]] of Object.entries(layers)) {
    const row = document.createElement('label')
    const box = document.createElement('input')
    box.id = name
    box.type = 'checkbox'
    box.checked = true
    box.onchange = applyLayers
    row.append(box, label)
    $('layers').append(row)
  }
  $('colors').onchange = applyLayers
  clothes.onchange = () => {
    for (const name of clothing) $(name).checked = clothes.checked
    applyLayers()
  }

  const loader = new GLTFLoader()
  const models = new Map()
  async function open() {
    const id = asset.value
    delete document.body.dataset.ready
    output.textContent = 'Đang mở…'
    asset.disabled = true
    if (!models.has(id)) {
      const bytes = Uint8Array.fromBase64($('glb-' + id).textContent)
      const { scene: object, animations } = await loader.parseAsync(bytes.buffer, '')
      if (id === 'king') {
        for (const name of Object.keys(layers)) {
          const mesh = object.getObjectByName(name)
          if (lap) mesh.castShadow = mesh.receiveShadow = true
          mesh.material = mesh.material.clone()
          colors.set(name, mesh.material.color.clone())
        }
      }
      if ($('normal')) {
        const layersWithNormals = Object.keys(layers).map(name => object.getObjectByName(name).material).filter(m => m.normalMap)
        const maps = layersWithNormals.map(material => material.normalMap)
        $('normal').onchange = () => {
          layersWithNormals.forEach((material, i) => {
            material.normalMap = $('normal').checked ? maps[i] : null
            material.needsUpdate = true
          })
          draw()
        }
      }
      if ($('motion-data')) playback = player(object, animations, scene, camera, orbit, draw, frame)
      models.set(id, object)
    }
    if (model) scene.remove(model)
    model = models.get(id)
    scene.add(model)
    if ($('rig-data')) resetRig = attachRig(model, scene, draw)
    const box = new T.Box3()
    if (playback) {
      for (const name of Object.keys(layers)) box.expandByObject(model.getObjectByName(name), true)
    } else box.setFromObject(model, true)
    const size = box.getSize(new T.Vector3()).multiplyScalar(1000)
    const center = box.getCenter(new T.Vector3()).multiplyScalar(1000)
    const dimensions = [size.x, size.z, size.y]
    $('stats').textContent = dimensions.map(n => n.toFixed(2).replace('.', ',')).join(' × ') + ' mm'
    $('stats').dataset.mm = JSON.stringify(dimensions)
    const king = id === 'king'
    $('panel').hidden = !king
    const target = king ? (lap?.target ?? [0, 3, 55]) : [center.x, -center.z, center.y]
    const extent = king ? (lap?.extent ?? 122) : size.length() * 1.08
    poses = Object.fromEntries(angles.map((label, i) => [45*i, [label, 45*i, target, extent]]))
    if (king) {
      Object.assign(poses, lap?.views ?? details)
      if (playback) {
        for (const id of ['handR','handL','palmR','palmL']) poses[id][3] = 24
        poses.grip = ['Chuôi kiếm', 0, [0, 0, 0], 24]
      }
      applyLayers(false)
    } else {
      const width = Math.hypot(size.x, size.z) * 1.12
      poses.bottom = ['Đáy', 0, target, width, -100]
      poses.top = ['Từ trên', 0, target, width, 100]
      if (id === 'sword') poses.grip = ['Chuôi kiếm', 20, [0, 0, 3], 20, .1]
      if (id === 'scabbard') poses.mouth = ['Miệng bao kiếm', 0, [0, 0, 0], 14, -3]
      if (id === 'king_throne') poses.seat = ['Mặt ghế', 35, [0, 0, 34], 68, .75]
    }
    view.replaceChildren(...Object.entries(poses).map(([key, [label]]) => new Option(label, key)))
    if (playback) playback.reset()
    else frame()
    output.textContent = ''
    asset.disabled = false
    document.body.dataset.ready = id
  }
  function failed(error) {
    output.textContent = 'Không mở được mô hình.'
    asset.disabled = false
    console.error(error)
  }
  asset.onchange = () => open().catch(failed)
  view.onchange = frame
  $('reset').onclick = () => {
    resetRig?.()
    playback?.reset()
    view.value = '0'
    if (asset.value === 'king') {
      for (const name of Object.keys(layers)) $(name).checked = true
      $('colors').checked = false
      applyLayers(false)
    }
    frame()
  }
  await open()
  window.addEventListener('resize', resize)
}
main().catch(error => {
  output.textContent = 'Không mở được mô hình.'
  console.error(error)
})
