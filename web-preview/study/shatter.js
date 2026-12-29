import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'

const V=T.Vector3
const hz=360, lifetime=1.4
const ready=RAPIER.init()

// Interleaved, non-indexed triangles. Positions and per-cell pivots in local mm.
export function readCells(cells,bytes){
  const array=new Float32Array(bytes)
  let offset=0
  function geometry(count,stride){
    const geo=new T.BufferGeometry()
    const data=new T.InterleavedBuffer(array.subarray(offset,offset+stride*count),stride)
    offset+=stride*count
    for(const [name,size,start] of [['position',3,0],['normal',3,3],['uv',2,6],['tangent',4,8]]){
      if(start<stride)geo.setAttribute(name,new T.InterleavedBufferAttribute(data,size,start))
    }
    return geo
  }
  const parts=cells.map(({outer,inner,center})=>({
    pivot:new V(...center),skin:geometry(outer,12),cut:geometry(inner,6)
  }))
  if(offset!==array.length)throw Error('Sai dữ liệu mảnh')
  return parts
}

export class ShatterSystem {
  static async create(board){
    await ready
    return new ShatterSystem(board)
  }
  constructor(board){
    this.board=board
    this.live=[]
    this.movers=[]
    this.hz=hz
    this.lifetime=lifetime
  }
  // Sample in world mm on the physics clock, independent of render cadence.
  bakeMotion(pose,bindings){
    const paths=bindings.map(({shapes})=>({shapes,frames:[]}))
    for(let i=0;i<=Math.round(lifetime*hz);i++){
      pose(i/hz)
      bindings.forEach(({node},j)=>paths[j].frames.push({
        position:node.getWorldPosition(new V()),
        rotation:node.getWorldQuaternion(new T.Quaternion())
      }))
    }
    return paths
  }
  // Build convex proxies once, before starting the presentation clock.
  prepare(parts){
    const world=new RAPIER.World({x:0,y:0,z:0})
    try{
      for(const part of parts){
        const attr=part.skin.attributes.position
        const points=new Float32Array(3*attr.count)
        const v=new V()
        for(let i=0;i<attr.count;i++)v.fromBufferAttribute(attr,i).toArray(points,i*3)
        const hull=world.createCollider(RAPIER.ColliderDesc.convexHull(points))
        part.collider=RAPIER.ColliderDesc.convexHull(hull.vertices().slice())
          .setDensity(.000002).setFriction(.72).setRestitution(.24)
      }
    }finally{world.free()}
  }
  // Piece owns reusable geometry and materials. Pose is a rigid local-mm to world-mm transform.
  strike({root,parts,surface,fracture,pose},point,direction,force=1,paths=[]){
    this.clear()
    const world=this.world=new RAPIER.World({x:0,y:-4200,z:0})
    world.lengthUnit=100
    world.timestep=1/hz
    world.integrationParameters.contact_natural_frequency=240
    this.origin=new V().setFromMatrixPosition(pose)
    const {center,rotation}=this.board
    this.inverse=rotation.clone().invert()
    this.local=new V()
    this.floor=world.createCollider(RAPIER.ColliderDesc.cuboid(240,3,240)
      .setTranslation(...center.toArray()).setRotation(rotation).setFriction(.86))
    for(const {shapes,frames} of paths){
      const {position,rotation}=frames[0]
      const body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(...position.toArray()).setRotation(rotation))
      for(const {box,cylinder,offset,skin=0} of shapes){
        const shape=box ? RAPIER.ColliderDesc.cuboid(...box) : RAPIER.ColliderDesc.cylinder(...cylinder)
        world.createCollider(shape.setTranslation(...offset).setContactSkin(skin)
          .setFriction(.18).setRestitution(0),body)
      }
      this.movers.push({body,frames})
    }
    const q=new T.Quaternion().setFromRotationMatrix(pose)
    const axis=direction.clone().normalize()
    this.steps=0
    for(const {pivot,skin,cut,collider} of parts){
      const mesh=new T.Group()
      for(const [geo,mat] of [[skin,surface],[cut,fracture]]){
        const m=new T.Mesh(geo,mat)
        m.castShadow=true
        mesh.add(m)
      }
      const p=pivot.clone().applyMatrix4(pose)
      mesh.position.copy(p)
      mesh.quaternion.copy(q)
      const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(...p.toArray()).setRotation(q).setCcdEnabled(true)
        .setLinearDamping(6.7).setAngularDamping(2.6))
      world.createCollider(collider,body)
      const mass=body.mass()
      const radial=p.clone().sub(point)
      const falloff=1/(1+radial.length()/33)
      // Keep the default burst near adjacent 60 mm squares without clipping trajectories.
      const speed=force*520*falloff*Math.pow(.008/Math.max(.003,mass),.22)
      const impulse=axis.clone().addScaledVector(radial.normalize(),.43)
      impulse.x+=radial.x*.09
      impulse.z+=radial.z*.09
      impulse.y+=.32
      body.applyImpulse(impulse.multiplyScalar(mass*speed),true)
      const spin=radial.cross(axis).multiplyScalar(speed*.042)
      body.setAngvel(spin,true)
      this.board.scene.add(mesh)
      this.live.push({mesh,body,pivot,rim:0})
    }
    root.visible=false
  }
  update(age){
    if(!this.world)return
    if(age>=lifetime)return this.clear()
    const goal=Math.floor(age*hz+1e-8)
    const {edge,center}=this.board
    const {inverse,local}=this
    while(this.steps<goal){
      // Keep the sweep free near the target. Brake horizontal travel progressively
      // towards neighbouring squares without slowing gravity or clamping positions.
      for(const {body,rim} of this.live){
        if(edge && rim>=edge)continue
        const p=body.translation()
        const radius=Math.hypot(p.x-this.origin.x,p.z-this.origin.z)
        if(radius<=38 || body.isSleeping())continue
        const drag=1/(1+50*T.MathUtils.smoothstep(radius,38,76)/hz)
        const v=body.linvel()
        body.setLinvel({x:v.x*drag,y:v.y,z:v.z*drag},false)
      }
      for(const {body,frames} of this.movers){
        const {position,rotation}=frames[this.steps+1]
        body.setNextKinematicTranslation(position)
        body.setNextKinematicRotation(rotation)
      }
      this.world.step()
      // Near an edge, retire fragments in board space even when a render
      // skips over the full excursion. The throne stage may be diagonal.
      if(edge)for(const part of this.live){
        if(part.rim>=edge)continue
        local.copy(part.body.translation()).sub(center).applyQuaternion(inverse)
        part.rim=Math.max(part.rim,Math.abs(local.x),Math.abs(local.z))
        if(part.rim>=edge)part.body.setEnabled(false)
      }
      this.steps++
    }
    const size=1-T.MathUtils.smoothstep(age,lifetime-.25,lifetime)
    for(const {body,mesh,rim} of this.live){
      mesh.visible=!edge || rim<edge
      // Synchronise the final transform even on a frame that skipped the
      // whole fade, so replay and single stepping end in the same state.
      mesh.position.copy(body.translation())
      mesh.quaternion.copy(body.rotation())
      mesh.scale.setScalar(edge ? size*(1-T.MathUtils.smoothstep(rim,edge-12,edge)) : size)
    }
    if(this.live.every(p=>!p.mesh.visible || p.body.isSleeping()))this.clear()
  }
  clear(){
    for(const {mesh} of this.live)mesh.removeFromParent()
    this.live.length=0
    this.movers.length=0
    this.floor=null
    this.world?.free()
    this.world=null
  }
}
