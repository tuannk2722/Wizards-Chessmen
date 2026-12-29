import { Box3, Group, MathUtils, Mesh, Object3D, Quaternion, Vector3 } from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { clip } from '../pawn/attack.ts'
import { halfBoardMm } from './dimensions.ts'
import { pieceFactor } from './pieceScale.ts'
import type { pawnPath } from './pawnPath.ts'

const steps=24
const hz=clip.fps*steps
const up=new Vector3(0,1,0)
export type Neighbour={node:Object3D,position:Vector3,angle:number}
export function prepareChips(chips:Group,type:'p'|'q'='p'){
  const pattern=type==='p' ? /^Chip_([012])[01][01]$/ : /^(?:Queen|Throne)_([012])_\d\d$/
  if(chips.children.length!==(type==='p'?12:20) ||
    new Set(chips.children.map(m=>m.name)).size!==chips.children.length)throw Error('Thiếu mảnh đá')
  return chips.children.map(node=>{
    const layer=node.name.match(pattern)?.[1]
    if(!layer)throw Error('Sai tầng vỡ')
    const points:number[]=[]
    const vertex=new Vector3()
    node.traverse(m=>{
      if(!(m instanceof Mesh))return
      const xyz=m.geometry.attributes.position
      for(let i=0;i<xyz.count;i++){
        vertex.fromBufferAttribute(xyz,i).multiplyScalar(1000)
        points.push(vertex.x,vertex.y,vertex.z)
      }
      m.castShadow=m.receiveShadow=true
    })
    const shape=RAPIER.ColliderDesc.convexHull(new Float32Array(points))
    if(!shape)throw Error('Thiếu bao lồi của mảnh đá')
    shape.setDensity(.000002).setRestitution(.18).setFriction(.72).setCollisionGroups(0x00010002)
    return {node,pivot:node.position.clone().multiplyScalar(1000),delay:Number(layer)*.75*steps,shape}
  })
}

// Same solver, release order and impulses as the approved study. Work in
// board-space mm so the floor ends at the actual edge of the playing field.
export function breakPawn(chips:Group,parts:ReturnType<typeof prepareChips>,pose:ReturnType<typeof pawnPath>,
  defending:number,offset:Vector3,neighbours:Neighbour[]){
  const world=new RAPIER.World({x:0,y:-4200,z:0})
  try {
    world.timestep=1/hz
    world.lengthUnit=100
    world.integrationParameters.contact_natural_frequency=240
    const edge=halfBoardMm
    world.createCollider(RAPIER.ColliderDesc.cuboid(edge,3,edge).setTranslation(0,-3,0).setFriction(.88))
    const hit=pose(clip.impact)
    const center=hit.position.clone().setY(0).multiplyScalar(1000)
    const hammer=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(...hit.position.multiplyScalar(1000).toArray()).setRotation(hit.rotation))
    // M3.3A compression proxy in source mm. Its bottom follows the sole.
    const factor=pieceFactor('p')
    const halfHeight=24*factor
    world.createCollider(RAPIER.ColliderDesc.cuboid(16.6*factor,halfHeight,11.6*factor)
      .setTranslation(0,halfHeight,0).setFriction(.04),hammer)
    for(const {node,position,angle} of neighbours){
      const base=position.clone().multiplyScalar(1000)
      if(base.distanceTo(center)>150)continue
      const box=new Box3()
      for(const child of node.children){
        if(!(child instanceof Mesh))continue
        child.updateMatrix()
        if(!child.geometry.boundingBox)child.geometry.computeBoundingBox()
        box.union(child.geometry.boundingBox!.clone().applyMatrix4(child.matrix))
      }
      if(box.isEmpty())continue
      const rotation=new Quaternion().setFromAxisAngle(up,angle)
      const mid=box.getCenter(new Vector3()).multiplyScalar(1000).applyQuaternion(rotation).add(base)
      const half=box.getSize(new Vector3()).multiplyScalar(500)
      world.createCollider(RAPIER.ColliderDesc.cuboid(half.x,half.y,half.z).setTranslation(...mid.toArray())
        .setRotation(rotation).setFriction(.7).setRestitution(.1))
    }
    const orientation=new Quaternion().setFromAxisAngle(up,defending)
    const live=parts.map(({node,shape,pivot,delay})=>{
      const radial=pivot.clone().addScaledVector(offset,1000).applyQuaternion(orientation)
      const point=radial.clone().add(center)
      const body=world.createRigidBody(RAPIER.RigidBodyDesc.fixed()
        .setTranslation(...point.toArray()).setRotation(orientation).setCcdEnabled(true)
        .setLinearDamping(5.8).setAngularDamping(3.2))
      const hull=world.createCollider(shape,body)
      return {node,body,delay,vertices:hull.vertices(),dir:radial.setY(0).normalize(),rim:0}
    })
    let step=0
    function advance(){
      const {position,rotation}=pose(clip.impact+(step+1)/steps)
      hammer.setNextKinematicTranslation(position.multiplyScalar(1000))
      hammer.setNextKinematicRotation(rotation)
      for(const part of live){
        const {body,dir,delay}=part
        if(part.rim>=edge)continue
        if(step===(clip.land-clip.impact)*steps)body.collider(0).setCollisionGroups(0x00010003)
        if(step===delay){
          body.setBodyType(RAPIER.RigidBodyType.Dynamic,true)
          const speed=(720-delay/steps*24)*(.006/body.collider(0).mass())**.18
          body.setLinvel(dir.clone().setY(delay===0?.02:.12).multiplyScalar(speed),true)
          body.setAngvel({x:dir.z*16,y:dir.x*6,z:-dir.x*16},true)
        } else if(step>delay && !body.isSleeping()){
          const p=body.translation()
          // Retire fragments as they cross the rim. Track the furthest
          // excursion on the physics clock so a rebound cannot regrow one.
          part.rim=Math.max(part.rim,Math.abs(p.x),Math.abs(p.z))
          if(part.rim>=edge){
            body.setEnabled(false)
            continue
          }
          const radius=Math.hypot(p.x-center.x,p.z-center.z)
          if(radius<=45)continue
          const drag=1/(1+Math.min(65,(radius-45)*1.6)/hz)
          const v=body.linvel()
          body.setLinvel({x:v.x*drag,y:v.y,z:v.z*drag},false)
        }
      }
      world.step()
      step++
    }
    const vertical=new Vector3(), inverse=new Quaternion()
    function update(frame:number){
      chips.visible=frame>=clip.impact && frame<79
      if(!chips.visible)return
      const goal=Math.floor((frame-clip.impact)*steps+1e-8)
      while(step<goal)advance()
      const fade=1-MathUtils.smoothstep(frame,71,79)
      for(const {body,node,vertices,rim} of live){
        const p=body.translation(),q=body.rotation()
        const extent=Math.max(rim,Math.abs(p.x),Math.abs(p.z))
        node.visible=extent<edge
        if(!node.visible)continue
        const size=fade*(1-MathUtils.smoothstep(extent,edge-12,edge))
        node.quaternion.set(q.x,q.y,q.z,q.w)
        node.scale.setScalar(size)
        let y=p.y
        // Whole-body correction of small floor penetrations.
        vertical.copy(up).applyQuaternion(inverse.copy(node.quaternion).invert())
        for(let i=0;i<vertices.length;i+=3)y=Math.max(y,-size*(
          vertical.x*vertices[i]+vertical.y*vertices[i+1]+vertical.z*vertices[i+2]))
        node.position.set(p.x,y,p.z).multiplyScalar(.001)
      }
    }
    return {update,dispose:()=>world.free()}
  }catch(error){
    world.free()
    throw error
  }
}
