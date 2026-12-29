import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { centered, freeze, jumpingKnight, singleMesh, stone } from '../scripts/m31-pieces.ts'
import scale from '../../assets/scale.json' with {type:'json'}
import { knightScale } from './dimensions.ts'
import { pieceFactor } from './pieceScale.ts'

export const queenFactor = pieceFactor('q')
export const mountedFactor = knightScale*pieceFactor('n')

// Bake transforms into the static layers once. Keep a flat list for the
// neighbour volumes, ray tests and contact shadows shared by both attacks.
function layers(scene:T.Group, king:boolean) {
  const body:T.BufferGeometry[]=[], props:T.BufferGeometry[]=[]
  scene.updateMatrixWorld(true)
  scene.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    const geometry=mesh.geometry.applyMatrix4(mesh.matrixWorld)
    if(king && ['SwordMesh','ScabbardMesh','KingThroneMesh'].includes(mesh.name)){
      geometry.deleteAttribute('uv')
      props.push(geometry)
    }else{
      if(!king && !geometry.attributes.color)throw Error('Thiếu màu chạm đá')
      body.push(geometry)
    }
  })
  if(king && (body.length!==9 || props.length!==3))throw Error('Sai lớp Vua r11')
  return (king?[body,props]:[body]).map(group=>{
    const geometry=mergeGeometries(group)
    if(!geometry)throw Error('Không ghép được các lớp')
    return geometry
  })
}

// R3F leaves external primitives to their owner. Both sides and promoted
// pieces share buffers and textures, so dispose each only once on unload.
export function disposeModels(roots:Iterable<T.Object3D>){
  const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>()
  const textures=new Set<T.Texture>(),skeletons=new Set<T.Skeleton>()
  for(const root of roots)root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    geometries.add(mesh.geometry)
    if(mesh instanceof T.SkinnedMesh)skeletons.add(mesh.skeleton)
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])materials.add(m)
  })
  for(const m of materials){
    for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value)
    m.dispose()
  }
  for(const t of textures)t.dispose()
  for(const g of geometries)g.dispose()
  for(const s of skeletons)s.dispose()
}

type Reader=(name:string)=>Promise<ArrayBuffer>

export async function loadPieces(load:Reader) {
  const glb=async(name:string)=>new GLTFLoader().parseAsync(await load(name+'.glb'),'')
  const pose=async()=>{
    const stream=new Blob([await load('queen.json.gz')]).stream()
    return T.AnimationClip.parse(await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).json())
  }
  const templates=new Map<string,T.Group>()
  const rig:{knight:ReturnType<typeof jumpingKnight>}={knight:null}
  const names={
    p:'pawn',n:'knight',q:'queen',k:'lap',
    b:'bishop-'+scale.bishopTake,r:'rook-'+scale.rookTake
  }
  async function prepare(type:keyof typeof names){
    const name=names[type]
    const asset=await glb(name)
    const {scene}=asset
    const carved=type==='b'||type==='r'
    const palette:T.MeshStandardMaterial[]=carved?[]:await asset.parser.getDependencies('material')
    let body:T.BufferGeometry, props:T.BufferGeometry|undefined
    let chair:T.Mesh|undefined
    if(type==='q'||type==='n'){
      const mixer=new T.AnimationMixer(scene)
      mixer.clipAction(type==='n'?asset.animations[0]:await pose()).play()
      mixer.setTime(0)
      if(type==='q'){
        chair=singleMesh(await glb('throne'))
        scene.getObjectByName('ThroneRoot')!.add(chair)
      }else rig.knight=jumpingKnight(asset,mixer)
      body=freeze(scene)
      if(chair)chair.applyMatrix4(chair.parent!.matrixWorld)
    }else if(type==='p')body=singleMesh(asset).geometry
    else [body,props]=layers(scene,type==='k')

    for(const side of ['w','b']){
      const group=new T.Group()
      group.name=side+type
      const material=carved?stone(side):palette.find(m=>m.name===(side==='w'?'Ivory':'Crimson'))
      if(!material)throw Error('Thiếu vật liệu '+group.name)
      const figure=new T.Mesh(body,material)
      if(type==='n')figure.scale.setScalar(knightScale)
      group.add(figure)
      if(props||chair){
        const surface=stone(side)
        surface.vertexColors=false
        surface.color.multiply(new T.Color(0xeed9b1))
        const prop=chair?chair.clone():new T.Mesh(props,surface)
        if(chair)surface.normalMap=(chair.material as T.MeshStandardMaterial).normalMap
        prop.material=surface
        group.add(prop)
      }
      centered(group)
      for(const mesh of group.children){
        mesh.position.multiplyScalar(pieceFactor(type))
        mesh.scale.multiplyScalar(pieceFactor(type))
      }
      group.updateMatrixWorld(true)
      templates.set(group.name,group)
    }
  }
  await Promise.all((Object.keys(names) as (keyof typeof names)[]).map(prepare))
  function create(type:string,side:string){
    const model=templates.get(side+type)
    if(!model)throw Error('Sai loại hoặc phe quân cờ')
    return model.clone()
  }
  const {knight}=rig
  if(!knight)throw Error('Thiếu động tác nhảy K03')
  const roots=[...templates.values(),knight.model]
  function dispose(board:T.Object3D){
    disposeModels([board,...roots])
  }
  return {knight,create,dispose}
}
