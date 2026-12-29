import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { prepareChips } from './pawnBreak.ts'
import { freshStone } from './pawnDust.ts'
import { pieceFactor } from './pieceScale.ts'

// A target owns its cut surfaces and local pivots. The impulse belongs to
// the attack. Keep the board-space original when adapting to the throne's mm.
export async function fracture(bytes:ArrayBuffer,type:'p'|'q'){
  const [{scene:chips}]=await Promise.all([new GLTFLoader().parseAsync(bytes,''),RAPIER.init()])
  // Scale local pivots and both surface layers before deriving Rapier hulls.
  // Rendering owns node.scale during the fade, so it must start at one.
  const factor=pieceFactor(type)
  if(factor!==1){
    for(const node of chips.children)node.position.multiplyScalar(factor)
    const geometries=new Set<T.BufferGeometry>()
    chips.traverse(o=>{if(o instanceof T.Mesh)geometries.add(o.geometry)})
    for(const geometry of geometries)geometry.scale(factor,factor,factor)
  }
  const parts=prepareChips(chips,type)
  const fresh=freshStone()
  chips.name=type==='p'?'PawnShards':'QueenShards'
  const skin:{mesh:T.Mesh,index:number}[]=[]
  const originals=new Set<T.MeshStandardMaterial>()
  chips.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    originals.add(o.material)
    if(o.material.name==='Fresh')o.material=fresh
    else skin.push({mesh:o,index:o.material.name==='Throne'?1:0})
  })
  for(const m of originals){
    for(const map of [m.map,m.normalMap,m.roughnessMap])map?.dispose()
    m.dispose()
  }
  function dress(victim:T.Object3D,color:string){
    for(const {mesh,index} of skin)mesh.material=(victim.children[index] as T.Mesh).material
    fresh.color.set(color==='w'?0xffe8bb:0xb95149)
  }
  function dispose(){
    chips.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    fresh.map?.dispose()
    fresh.dispose()
  }
  return {chips,parts,dress,dispose}
}

export type Fracture=Awaited<ReturnType<typeof fracture>>
export type Targets=Partial<Record<'p'|'q',Fracture>>

export function sweptParts({parts}:Fracture){
  return parts.map(({node,pivot})=>{
    const meshes=node.children as T.Mesh[]
    function geometry(cut:boolean){
      const mesh=meshes.find(m=>((m.material as T.Material).name==='Fresh')===cut)
      if(!mesh)throw Error('Thiếu mặt mảnh đá')
      return mesh.geometry.clone().scale(1000,1000,1000)
    }
    return {pivot:pivot.clone(),skin:geometry(false),cut:geometry(true)}
  })
}
