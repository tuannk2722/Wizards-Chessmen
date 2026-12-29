import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cell, knightScale } from '../game/dimensions.ts'

type Reader = (file: string) => Promise<ArrayBuffer>
type Factory = (type: string, color: string) => T.Group

// Freeze the evaluated F0 pose once, including corrective morphs, tangent
// directions and handedness. Geometry and textures are shared across clones.
export function freeze(root: T.Group) {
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

export function centered(group: T.Group) {
  const bounds = new T.Box3().setFromObject(group, true)
  const middle = bounds.getCenter(new T.Vector3())
  const size = bounds.getSize(new T.Vector3())
  if (!(size.x > 0 && size.z > 0 && size.x <= cell && size.z <= cell && size.y > .05 && size.y < .11))
    throw Error('Sai kích thước quân cờ ' + group.name)
  middle.y = bounds.min.y
  for (const mesh of group.children) {
    mesh.position.sub(middle)
    mesh.castShadow = mesh.receiveShadow = true
  }
  return group
}

export function singleMesh(gltf: GLTF) {
  const mesh = gltf.scene.children[0]
  if (!(mesh instanceof T.Mesh) || gltf.scene.children.length !== 1) throw Error('Sai lưới tĩnh')
  return mesh
}

// Only one ply is presented at a time. Reuse one rig for all blocked jumps,
// with the exact K01 rest pose on both sides of the transition.
export function jumpingKnight(gltf: GLTF, mixer:T.AnimationMixer) {
  const rest=mixer.clipAction(gltf.animations[0])
  const clip=T.AnimationClip.findByName(gltf.animations,'K03_Fence_Jump')?.clone()
  if (!clip) return null
  // The board owns world translation. K03's baked 60 mm advance stays out.
  clip.tracks=clip.tracks.filter(t=>t.name!=='KnightRoot.position')
  const jump=mixer.clipAction(clip).play()
  const model=new T.Group()
  model.add(gltf.scene)
  function sample(frame:number, weight:number) {
    rest.time=0
    jump.time=frame/30
    rest.setEffectiveWeight(1-weight)
    jump.setEffectiveWeight(weight)
    mixer.update(0)
  }
  function mount(template:T.Group) {
    model.name=template.name
    const figure=template.children[0] as T.Mesh
    gltf.scene.position.copy(figure.position)
    gltf.scene.scale.copy(figure.scale)
    gltf.scene.traverse(mesh=>{
      if (!(mesh instanceof T.SkinnedMesh)) return
      mesh.material=figure.material
      mesh.castShadow=mesh.receiveShadow=true
      mesh.frustumCulled=false
    })
    sample(0,0)
  }
  // The approved M2 cells were cut in bind pose. Fade K01 out before
  // contact. mount() restores its full weight for the next K03 jump.
  function brace(weight:number,offset:T.Vector3) {
    rest.setEffectiveWeight(1-weight)
    jump.setEffectiveWeight(0)
    gltf.scene.position.copy(offset)
    mixer.update(0)
  }
  return {model,mount,sample,brace}
}

type Pieces = { create: Factory, knight: ReturnType<typeof jumpingKnight> }

export async function loadPieces(load: Reader): Promise<Pieces> {
  const models = new Map<string, T.Group>()
  let knight: ReturnType<typeof jumpingKnight> = null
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
      if (type === 'n') knight=jumpingKnight(gltf,mixer)
      if (chair) chair.applyMatrix4(chair.parent!.matrixWorld)
    } else {
      geometry = singleMesh(gltf).geometry
    }
    for (const color of ['w', 'b']) {
      const side = color === 'w' ? 'Ivory' : 'Crimson'
      const model = new T.Group()
      model.name = color + type
      const carved = type === 'p' && palette.some(m => m.name === 'Ivory')
      const material = rigged || carved ? palette.find(m => m.name === side) : stone(color)
      if (!material) throw Error('Thiếu vật liệu ' + side)
      const figure = new T.Mesh(geometry, material)
      // Keep the lance, mount and rider facing +Z and inside the square at any yaw.
      if (type === 'n') figure.scale.setScalar(knightScale)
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
  const create:Factory = (type, color) => {
    const template = models.get(color + type)
    if (!template) throw Error('Sai loại hoặc phe quân cờ')
    return template.clone()
  }
  return {create,knight}
}

export function stone(color: string) {
  // The same linear multiplier is embedded in all three M2 variants.
  return new T.MeshStandardMaterial({
    vertexColors: true, roughness: .72, side: T.DoubleSide,
    color: color === 'w' ? new T.Color(1, 1, 1) : new T.Color(.41, .048, .074)
  })
}
