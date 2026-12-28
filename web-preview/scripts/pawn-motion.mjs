import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Vector3, Quaternion } from 'three'
import { attack, clip, target } from '../pawn/attack.ts'
import { unpack } from './glb.mjs'

const vector = a => new Vector3().fromArray(a).multiplyScalar(1000)
const sample = (position,rotation) => [position.x,position.y,position.z,rotation.x,rotation.y,rotation.z,rotation.w]
function vertices({doc,view},node) {
  return doc.meshes[node.mesh].primitives.flatMap(p=>{
    const a=doc.accessors[p.attributes.POSITION]
    assert.ok(a.componentType===5126 && a.type==='VEC3' && !a.byteOffset && !doc.bufferViews[a.bufferView].byteStride)
    const b=view(a.bufferView)
    const xyz=new Float32Array(b.buffer,b.byteOffset,a.count*3)
    return Array.from({length:a.count},(_,i)=>vector(xyz.subarray(i*3,i*3+3)))
  })
}

// Bake only the review take. Fixed substeps so the same impacts can be scrubbed
// backwards and inspected in both Blender and Chrome without re-running a world.
function scatter(glb, scale, pose) {
  const world=new RAPIER.World({x:0,y:-4200,z:0})
  try {
    const steps=24
    world.timestep=1/(steps*clip.fps)
    world.lengthUnit=100
    world.integrationParameters.contact_natural_frequency=240
    world.createCollider(RAPIER.ColliderDesc.cuboid(280,3,280).setTranslation(0,-3,0).setFriction(.88))
    const hit=pose(clip.impact)
    const hammer=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(...hit.position.toArray()).setRotation(hit.rotation))
    world.createCollider(RAPIER.ColliderDesc.cuboid(16.6,24,11.6).setTranslation(0,24,0).setFriction(.04),hammer)
    const parts=glb.doc.nodes.filter(n=>n.name.startsWith('Chip_')).map(node=>{
      const pivot=vector(node.translation)
      pivot.y*=scale
      const pts=vertices(glb,node)
      for(const p of pts)p.y*=scale
      const body=world.createRigidBody(RAPIER.RigidBodyDesc.fixed()
        .setTranslation(...pivot.clone().add(target).toArray()).setCcdEnabled(true)
        .setLinearDamping(5.8).setAngularDamping(3.2))
      const hull=RAPIER.ColliderDesc.convexHull(Float32Array.from(pts.flatMap(p=>p.toArray())))
      // Convex proxies overlap at cut seams. Let the fracture open before enabling mutual contacts.
      world.createCollider(hull.setDensity(.000002).setRestitution(.18).setFriction(.72).setCollisionGroups(0x00010002),body)
      return {body,pivot,pts,name:node.name,layer:Number(node.name[5]),keys:[]}
    })
    assert.equal(parts.length,12)
    for(let step=0;step<=(clip.end-clip.impact)*steps;step++){
      const {position,rotation}=pose(clip.impact+(step+1)/steps)
      hammer.setNextKinematicTranslation(position)
      hammer.setNextKinematicRotation(rotation)
      for(const {body,pivot,layer,keys} of parts){
        const delay=layer*.75*steps
        if(step%(steps/2)===0)keys.push(sample(body.translation(),body.rotation()))
        if(step===(clip.land-clip.impact)*steps)body.collider(0).setCollisionGroups(0x00010003)
        if(step>delay) {
          const p=body.translation()
          const radius=Math.hypot(p.x-target.x,p.z-target.z)
          if(radius>45){
            const drag=1/(1+Math.min(65,(radius-45)*1.6)*world.timestep)
            const v=body.linvel()
            body.setLinvel({x:v.x*drag,y:v.y,z:v.z*drag},false)
          }
        }
        if(step!==delay)continue
        body.setBodyType(RAPIER.RigidBodyType.Dynamic,true)
        const mass=body.collider(0).mass()
        const dir=pivot.clone().setY(0).normalize()
        const speed=(720-layer*18)*(.006/mass)**.18
        body.setLinvel(dir.clone().setY(delay===0?.02:.12).multiplyScalar(speed),true)
        body.setAngvel({x:dir.z*16,y:dir.x*6,z:-dir.x*16},true)
      }
      world.step()
    }
    let lowest=0,radius=0,inside=0
    const p=new Vector3(), q=new Quaternion(), offset=new Vector3()
    // Correct small solver penetrations on the whole rigid body, never on individual vertices.
    for(const {keys,pts} of parts)for(const [i,key] of keys.entries()){
      offset.fromArray(key)
      q.fromArray(key,3)
      radius=Math.max(radius,Math.hypot(offset.x-target.x,offset.z-target.z))
      let floor=0
      const striker=pose(clip.impact+i/2)
      const inv=striker.rotation.invert()
      for(const vertex of pts){
        p.copy(vertex).applyQuaternion(q).add(offset)
        floor=Math.min(floor,p.y)
        p.sub(striker.position).applyQuaternion(inv)
        inside=Math.max(inside,Math.min(p.y,14-Math.abs(p.x),9-Math.abs(p.z),48-p.y))
      }
      lowest=Math.min(lowest,floor)
      key[1]-=floor
    }
    console.log({scale,lowest,radius,inside})
    assert.ok(lowest>=-1 && radius<100 && inside<.1,'Fragment escaped or trapped')
    return Object.fromEntries(parts.map(({name,keys})=>[name,keys]))
  } finally { world.free() }
}

export async function takes(pawn,chips,gauge){
  await RAPIER.init()
  const model=unpack(pawn)
  const points=vertices(model,model.doc.nodes[0])
  const sole=points.filter(p=>p.y<8)
  const tall=Math.max(...points.map(p=>p.y))
  const result={}
  for(const height of [40,tall,90]){
    const {pose,peak}=attack(sole,height)
    const frames=Array.from({length:clip.end*2+1},(_,i)=>{
      const {position,rotation}=pose(i/2)
      return sample(position,rotation)
    })
    const real=height===tall
    const fragments=scatter(unpack(real?chips:gauge),real?1:height/59,pose)
    for(const keys of [frames,...Object.values(fragments)]){
      for(const key of keys){
        assert.ok(key.every(Number.isFinite))
        assert.ok(Math.abs(new Quaternion().fromArray(key,3).length()-1)<1e-5)
      }
    }
    result[real?'pawn':height]={height,peak,frames,fragments}
  }
  return {clip,takes:result}
}
