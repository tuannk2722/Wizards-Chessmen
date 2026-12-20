import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const angles = {
  hero: [0.55, 0.27, 1], front: [0, 0.01, 1], back: [0, 0.01, -1],
  left: [1, 0.01, 0], right: [-1, 0.01, 0], top: [0, 1, 0.001]
}

export function createStage(container, onOrbit) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  container.append(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(29, 1, 0.0003, 2)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.minDistance = .018
  controls.maxDistance = .72
  controls.maxPolarAngle = Math.PI * .51
  controls.addEventListener('start', onOrbit)
  const draw = () => renderer.render(scene, camera)
  controls.addEventListener('change', draw)

  const key = new THREE.DirectionalLight(0xffebce, 2.85)
  key.position.set(-.12, .21, .14)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -.12, right: .12, top: .12, bottom: -.12, near: .02, far: .6 })
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.normalBias = .00014
  key.shadow.bias = -.0003
  key.shadow.intensity = .55
  const rim = new THREE.DirectionalLight(0xffdeae, 2.1)
  rim.position.set(.09, .13, -.12)
  scene.add(key, rim, new THREE.HemisphereLight(0xdbeaff, 0x988476, 1.1))

  const base = new THREE.Group()
  scene.add(base)
  function tier(radius, depth, top, color, metalness) {
    const surface = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, 128),
      new THREE.MeshStandardMaterial({ color, roughness: .59, metalness }))
    surface.position.y = top - depth / 2
    surface.receiveShadow = true
    base.add(surface)
  }
  tier(.050, .0025, -.00003, 0x334445, .12)
  tier(.0502, .00048, -.00253, 0xb99b62, .48)
  tier(.051, .003, -.00301, 0x182326, .24)
  for (const radius of [.046, .047]) {
    const trim = new THREE.Mesh(new THREE.RingGeometry(radius, radius + .00018, 128),
      new THREE.MeshBasicMaterial({ color: 0xae976e }))
    trim.rotation.x = -Math.PI / 2
    trim.position.y = -.00001
    base.add(trim)
  }

  let current, center, size, selected = 'hero'
  function view(name) {
    if (!current) return
    selected = name
    const diameter = base.scale.x * .102
    const height = name === 'top' ? Math.max(size.z, diameter) : size.y
    const span = Math.max(height, Math.max(size.x, size.z, diameter) / camera.aspect)
    const distance = span * (name === 'hero' ? .74 : .64) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    controls.target.copy(center)
    if (name === 'hero') controls.target.y -= size.y * .10
    camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(...angles[name]).normalize(), distance)
    controls.update()
    draw()
  }

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = container
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(clientWidth, clientHeight, false)
    view(selected)
  }).observe(container)

  function show(model, pose) {
    const box = new THREE.Box3().setFromObject(model, true)
    const extent = box.getSize(new THREE.Vector3())
    const mm = [extent.x, extent.z, extent.y].map(v => v * 1000)
    if (Math.abs(box.min.y) > 1e-6 || mm.some((v, i) => !Number.isFinite(v) || Math.abs(v - pose.sizeMm[i]) > .001)) {
      throw new Error('Sai đơn vị hoặc trục tọa độ')
    }
    for (const name of Object.keys(pose.layers)) {
      const mesh = model.getObjectByName(name)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.material.shadowSide = THREE.BackSide
      mesh.material.color.set(0xe0c59c)
      mesh.material.roughness = .72
    }
    if (current) scene.remove(current)
    current = model
    size = extent
    base.scale.setScalar(size.y * 8.5)
    center = box.getCenter(new THREE.Vector3())
    scene.add(model)
    view(selected)
  }
  return { show, view, draw }
}
