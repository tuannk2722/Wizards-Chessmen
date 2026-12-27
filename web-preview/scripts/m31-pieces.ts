import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Reader = (file: string) => Promise<ArrayBuffer>
type Factory = (type: string, color: string) => T.Group

// Freeze the evaluated F0 pose once, including corrective morphs, tangent
// directions and handedness. Geometry and textures are shared across clones.
function freeze(root: T.Group) {
  const layers: T.BufferGeometry[] = []
  const dir = new T.Vector4(), point = new T.Vector3()
  root.updateMatrixWorld(true)
  root.traverse(mesh => {
    if (!(mesh instanceof T.SkinnedMesh)) return
    const source = mesh.geometry
    const layer = new T.BufferGeometry()
    layer.setIndex(source.index)
    layer.setAttribute('uv', source.attributes.uv)
    const positions = source.attributes.position.clone()
    for (let i = 0; i < positions.count; i++) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld)
      positions.setXYZ(i, point.x, point.y, point.z)
    }
    layer.setAttribute('position', positions)
    for (const name of ['normal', 'tangent']) {
      const attr = source.attributes[name].clone()
      const morphs = name === 'normal' ? source.morphAttributes.normal : undefined
      for (let i = 0; i < attr.count; i++) {
        dir.set(attr.getX(i), attr.getY(i), attr.getZ(i), 0)
        if (morphs) {
          for (let j = 0; j < morphs.length; j++) {
            const m = morphs[j], w = mesh.morphTargetInfluences![j]
            dir.x += m.getX(i) * w
            dir.y += m.getY(i) * w
            dir.z += m.getZ(i) * w
          }
        }
        mesh.applyBoneTransform(i, dir).applyMatrix4(mesh.matrixWorld).normalize()
        attr.setXYZ(i, dir.x, dir.y, dir.z)
      }
      layer.setAttribute(name, attr)
    }
    layers.push(layer)
  })
  return mergeGeometries(layers)
}

function centered(group: T.Group) {
  const bounds = new T.Box3().setFromObject(group, true)
  const middle = bounds.getCenter(new T.Vector3())
  const size = bounds.getSize(new T.Vector3())
  if (!(size.x > 0 && size.z > 0 && size.x <= .060 && size.z <= .060 && size.y > .05 && size.y < .11))
    throw Error('Sai kích thước quân cờ ' + group.name)
  middle.y = bounds.min.y
  for (const mesh of group.children) {
    mesh.position.sub(middle)
    mesh.castShadow = mesh.receiveShadow = true
  }
  return group
}

function singleMesh(gltf: GLTF) {
  const mesh = gltf.scene.children[0]
  if (!(mesh instanceof T.Mesh) || gltf.scene.children.length !== 1) throw Error('Sai lưới tĩnh')
  return mesh
}

export async function loadPieces(load: Reader): Promise<Factory> {
  const models = new Map<string, T.Group>()
  const glb = async (name: string) => new GLTFLoader().parseAsync(await load(name + '.glb'), '')
  async function pose(name: string) {
    const stream = new Blob([await load(name + '.json.gz')]).stream()
    return T.AnimationClip.parse(await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).json())
  }

  async function prepare([type, name]: string[]) {
    const gltf = await glb(name)
    const rigged = ['k', 'q', 'n'].includes(type)
    const chair = type === 'q' ? singleMesh(await glb('throne'))
      : type === 'k' ? singleMesh(await glb('king-chair')) : null
    const palette: T.MeshStandardMaterial[] = await gltf.parser.getDependencies('material')
    let geometry: T.BufferGeometry
    if (rigged) {
      const clip = type === 'n' ? gltf.animations[0] : await pose(name)
      const mixer = new T.AnimationMixer(gltf.scene)
      mixer.clipAction(clip).play()
      mixer.setTime(0)
      if (type === 'q' && chair) gltf.scene.getObjectByName('ThroneRoot')!.add(chair)
      geometry = freeze(gltf.scene)
      if (chair) chair.applyMatrix4(chair.parent!.matrixWorld)
    } else {
      geometry = singleMesh(gltf).geometry
    }
    for (const color of ['w', 'b']) {
      const side = color === 'w' ? 'Ivory' : 'Crimson'
      const model = new T.Group()
      model.name = color + type
      const material = rigged ? palette.find(m => m.name === side)! : stone(color)
      if (!material) throw Error('Thiếu vật liệu ' + side)
      const figure = new T.Mesh(geometry, material)
      // K01 is 76.83 mm from tail to lance. Place the intact assembly
      // diagonally, keeping all of it inside the same 60 mm square.
      if (type === 'n') figure.rotation.y = T.MathUtils.degToRad(-37)
      model.add(figure)
      if (chair) {
        const prop = chair.clone()
        prop.material = stone(color)
        if (type === 'q') {
          prop.material.vertexColors = false
          prop.material.normalMap = chair.material.normalMap
          prop.material.color.multiply(new T.Color(0xeed9b1))
        }
        model.add(prop)
      }
      models.set(model.name, centered(model))
    }
  }

  await Promise.all(Object.entries({
    p: 'pawn', r: 'rook', b: 'bishop', q: 'queen', k: 'king', n: 'knight'
  }).map(prepare))
  return (type, color) => {
    const template = models.get(color + type)
    if (!template) throw Error('Sai loại hoặc phe quân cờ')
    return template.clone()
  }
}

function stone(color: string) {
  // The same linear multiplier is embedded in all three M2 variants.
  return new T.MeshStandardMaterial({
    vertexColors: true, roughness: .72, side: T.DoubleSide,
    color: color === 'w' ? new T.Color(1, 1, 1) : new T.Color(.41, .048, .074)
  })
}
