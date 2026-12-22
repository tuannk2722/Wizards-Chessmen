import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const budgets = { low: [0.75, 0, 10], mid: [0.9, 1024, 18], high: [1, 2048, 30] }
const material = (color, metalness = 0) =>
  new T.MeshStandardMaterial({ color, metalness, roughness: 0.56 })
const ivory = 0xf2d9ac,
  ruby = 0x9e3440
export function batch(scene, geo, mat, placements, shadow = true) {
  const mesh = new T.InstancedMesh(geo, mat, placements.length)
  const transform = new T.Object3D()
  placements.forEach(([x, z, turn = 0, color = 0xffffff, y = 0], i) => {
    transform.rotation.y = turn
    transform.position.set(x, y, z)
    transform.updateMatrix()
    mesh.setMatrixAt(i, transform.matrix)
    mesh.setColorAt(i, new T.Color(color))
  })
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}

// Freeze a single evaluated pose and discard skin attributes for inactive pieces.
export function freeze(root) {
  const pieces = []
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.isMesh) return
    const g = new T.BufferGeometry()
    const xyz = o.geometry.attributes.position.clone()
    const p = new T.Vector3()
    for (let i = 0; i < xyz.count; i++) {
      o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld)
      xyz.setXYZ(i, p.x, p.y, p.z)
    }
    g.setAttribute('position', xyz)
    g.setIndex(o.geometry.index)
    pieces.push(g)
  })
  const geo = mergeGeometries(pieces)
  geo.computeVertexNormals()
  return geo
}

export function setup(scene, mode, quality, queen, assets) {
  const board = mode === 'board',
    pair = mode === 'pair'
  const slots = [],
    tiles = [],
    groups = {}
  let seats
  const surface = material(0xffffff)
  const foot = (x, z) => slots.push([x, z])
  const layout = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook']
  if (board) {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = (i - 3.5) * 0.06,
          z = (j - 3.5) * 0.06
        tiles.push([x, z, 0, (i + j) % 2 ? 0x74503b : 0xdfc398, -0.004])
        if (j > 1 && j < 6) continue
        const type = j === 1 || j === 6 ? 'pawn' : layout[i]
        const red = j < 2
        if ((type === 'queen' && red) || (type === 'knight' && !red && i === 1)) continue
        ;(groups[type] ??= []).push([x, z, red ? 0 : Math.PI, red ? ivory : ruby])
        foot(x, z)
      }
    batch(scene, new T.BoxGeometry(0.0598, 0.008, 0.0598), surface, tiles, false)
    for (const [w, y, h, color] of [
      [0.504, -0.013, 0.014, 0x38241f],
      [0.505, -0.008, 0.002, 0xb98b4d],
      [0.51, -0.022, 0.005, 0x251916],
    ]) {
      batch(scene, new T.BoxGeometry(w, h, w), material(color, 0.25), [[0, 0, 0, 0xffffff, y]], false)
    }
    for (const [type, places] of Object.entries(groups)) {
      if (type === 'queen') {
        seats = batch(scene, freeze(queen), surface, [...places, [-0.03, -0.09, 0, ivory]])
        seats.count = 1
        seats.frustumCulled = false
      } else batch(scene, assets[type], surface, places)
    }
  }
  const x = board ? -0.03 : pair ? -0.03 : 0,
    z = board ? -0.09 : pair ? -0.025 : 0
  queen.position.set(x, 0, z)
  foot(x, z)
  if (!board)
    batch(
      scene,
      new T.CylinderGeometry(pair ? 0.12 : 0.07, pair ? 0.12 : 0.07, 0.005, 80),
      material(0x304144),
      [[0, 0, 0, 0xffffff, -0.0026]],
      false,
    )
  let knight, bits
  const kx = x + 0.06,
    kz = z + 0.06
  if (board || pair) {
    knight = new T.Mesh(assets.knight, material(ruby))
    knight.castShadow = true
    knight.position.set(kx, 0, kz)
    scene.add(knight)
    foot(kx, kz)
    bits = new T.InstancedMesh(
      new T.DodecahedronGeometry(0.004),
      material(0xb45538, 0.32),
      budgets[quality][2],
    )
    bits.frustumCulled = false
    scene.add(bits)
  }
  const shadow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 p; void main(){ p=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:
      'varying vec2 p; void main(){gl_FragColor=vec4(.045,.018,.009,.64*(1.-smoothstep(.04,.5,length(p))));}',
  })
  const pads = batch(
    scene,
    new T.PlaneGeometry(0.064, 0.061).rotateX(-Math.PI / 2),
    shadow,
    slots.map(([a, b]) => [a, b, 0, 0xffffff, 0.00006]),
    false,
  )
  const obj = new T.Object3D()
  return (f, idle) => {
    if (seats) {
      seats.count = idle ? 2 : 1
      queen.visible = !idle
    }
    if (!knight) return
    const u = T.MathUtils.smoothstep(f, 67, 90) - T.MathUtils.smoothstep(f, 100, 132)
    knight.rotation.set(-0.32 * u, Math.PI - 0.55 * u, 0)
    knight.position.x = kx + 0.009 * u
    knight.position.y = 0.004 * u
    knight.scale.setScalar(1 - 0.98 * u)
    knight.visible = u < 0.99
    pads.count = slots.length - Number(!knight.visible)
    const t = (f - 67) / 46
    bits.visible = t >= 0 && t <= 1
    if (!bits.visible) return
    for (let i = 0; i < bits.count; i++) {
      const r = t * (0.022 + 0.006 * (i % 5)),
        phi = i * 2.4
      obj.position.set(
        kx + r * Math.cos(phi),
        0.002 + (0.025 + 0.01 * (i % 4)) * (1 - t) * (1 + 3 * t),
        kz + r * Math.sin(phi),
      )
      obj.rotation.set(phi, t * 7, phi + t * 5)
      obj.scale.setScalar(1 - t)
      obj.updateMatrix()
      bits.setMatrixAt(i, obj.matrix)
    }
    bits.instanceMatrix.needsUpdate = true
  }
}

// Keep the same lighting, resolution and shadow budget on both paths.
export function boardRenderer(renderer, scene, camera, fx) {
  let composer, fxaa
  if (fx) {
    composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new OutputPass())
    fxaa = new ShaderPass(FXAAShader)
    composer.addPass(fxaa)
  }
  return {
    fx,
    resize(w, h) {
      renderer.setSize(w, h, false)
      composer?.setSize(w, h)
      fxaa?.uniforms.resolution.value.set(1 / w, 1 / h)
    },
    draw() {
      if (composer) composer.render()
      else renderer.render(scene, camera)
    },
  }
}
