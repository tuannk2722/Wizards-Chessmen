import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadPieces as loadBase } from '../scripts/m31-pieces.ts'
import scale from '../../assets/scale.json' with {type:'json'}
import { cell, knightScale } from './dimensions.ts'

export const queenFactor = scale.percent.q/100
export const mountedFactor = knightScale*scale.percent.n/100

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

export async function loadPieces(load:Parameters<typeof loadBase>[0]) {
  const base=await loadBase(load)
  const replacements=new Map<string,T.BufferGeometry[]>()
  for(const [type,file] of [['k','lap'],['b','bishop-c4'],['r','rook-d4']]){
    const {scene}=await new GLTFLoader().parseAsync(await load(file+'.glb'),'')
    replacements.set(type,layers(scene,type==='k'))
  }
  const templates=new Map<string,T.Group>()
  for(const [type,percent] of Object.entries(scale.percent)){
    for(const side of ['w','b']){
      const group=base.create(type,side)
      const replacement=replacements.get(type)
      if(replacement){
        const materials=group.children.map(o=>(o as T.Mesh).material as T.MeshStandardMaterial)
        if(type==='k'){
          materials[1].vertexColors=false
          materials[1].color.multiply(new T.Color(0xeed9b1))
        }
        group.clear()
        replacement.forEach((geometry,i)=>group.add(new T.Mesh(geometry,materials[i])))
        const box=new T.Box3().setFromObject(group,true)
        const middle=box.getCenter(new T.Vector3()).setY(box.min.y)
        for(const mesh of group.children)mesh.position.sub(middle)
      }
      // The b7 loader already includes 0.87. Scale offsets and meshes
      // together so K03 and the seated attack can reuse the same origin.
      for(const mesh of group.children){
        mesh.position.multiplyScalar(percent/100)
        mesh.scale.multiplyScalar(percent/100)
        mesh.castShadow=mesh.receiveShadow=true
      }
      group.updateMatrixWorld(true)
      const box=new T.Box3().setFromObject(group,true)
      if(Math.abs(box.min.y)>1e-6 || box.getSize(new T.Vector3()).x>cell)throw Error(group.name)
      templates.set(group.name,group)
    }
  }
  return {knight:base.knight,create:(type:string,side:string)=>templates.get(side+type)!.clone()}
}
