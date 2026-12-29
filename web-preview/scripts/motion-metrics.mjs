import assert from 'node:assert/strict'
import { Box3, Group, Vector3 } from 'three'
import { loadPieces } from '../game/scaledPieces.ts'
import { Match } from '../game/match.ts'
import { planMotion } from '../game/motion.ts'
import { cell } from '../game/dimensions.ts'
import scale from '../../assets/scale.json' with {type:'json'}
import lap from '../../assets/characters/king/lap.json' with {type:'json'}
import knight from '../../assets/characters/knight/scale.json' with {type:'json'}

// Measure after the game loader has applied the rest pose, origin and scale.
// A box corner need not be on the mesh. Project actual vertices for d and r.
export function measureRest(man){
  const box=new Box3(), v=new Vector3()
  let d=0,r=0
  man.updateMatrixWorld(true)
  man.traverse(mesh=>{
    if(!mesh.isMesh)return
    const a=mesh.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).multiplyScalar(1000)
      box.expandByPoint(v)
      d=Math.max(d,Math.abs(v.x)+Math.abs(v.z))
      r=Math.max(r,Math.hypot(v.x,v.z))
    }
  })
  const {min,max}=box
  assert.ok(Math.max(Math.abs(max.x+min.x),Math.abs(max.z+min.z),Math.abs(min.y))<.001,man.name)
  assert.ok(r<cell*500 && Number.isFinite(max.y) && max.y>0,man.name)
  return {x:Math.max(max.x,-min.x),z:Math.max(max.z,-min.z),d,r,h:max.y}
}

// Any heading can project as much as √2 r onto an unnormalised diagonal.
// Round once, after projection. Motion clearance is a separate design choice.
export function restLimits({x,z,d,r,h}){
  const up=v=>Math.ceil(v*10)/10
  return {x:up(x),z:up(z),d:up(d),r:up(r),h:up(h),turned:up(Math.SQRT2*r)}
}

const intervals=120
function measureJump(pieces,height){
  const game=new Match()
  const plan=planMotion(game.commit(game.position,{from:'g1',to:'f3'}))
  assert.equal(plan.route,'jump')
  const rig=pieces.knight, v=new Vector3()
  rig.mount(pieces.create('n','w'))
  let radius=0,top=0,lowRadius=0,bottom=Infinity,horizontal=Infinity
  for(let f=0;f<=intervals;f++){
    const {jump,position}=plan.sample(plan.depart+plan.travel*f/intervals).find(p=>p.man.square==='g1')
    rig.sample(jump.frame,jump.weight)
    rig.model.updateMatrixWorld(true)
    rig.model.traverse(mesh=>{
      if(!mesh.isSkinnedMesh)return
      mesh.skeleton.update()
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
        const r=1000*Math.hypot(v.x,v.z), y=1000*(v.y+position.y)
        if(y<=height)lowRadius=Math.max(lowRadius,r)
        if(f/intervals>=.26 && f/intervals<=.74)horizontal=Math.min(horizontal,y)
        radius=Math.max(radius,r)
        top=Math.max(top,y)
        bottom=Math.min(bottom,y)
      }
    })
  }
  assert.ok(lowRadius<cell*500 && bottom>=-.0001 && horizontal>height && Number.isFinite(top) && top>height,
    'K03 không vượt được quân đứng hoặc xuyên mặt bàn')
  // Reserve one more mm beyond the sampled envelope for camera framing.
  return {radius:Math.ceil(radius)+1,top:Math.ceil(top)+1}
}

export async function measureMotion(data){
  // Node needs GLTFLoader's image API, but no texture pixels for vertex tests.
  globalThis.self??=globalThis
  globalThis.createImageBitmap??=async()=>({})
  const pieces=await loadPieces(async file=>Uint8Array.from(Buffer.from(data[file],'base64')).buffer)
  try{
    const bounds={}
    for(const type of 'pnbrqk'){
      const value=measureRest(pieces.create(type,'w'))
      assert.deepEqual(value,measureRest(pieces.create(type,'b')),type)
      bounds[type]=restLimits(value)
    }
    const height=Math.ceil(Math.max(...Object.values(bounds).map(b=>b.h)))
    return {
      unit:'mm',source:{scale:scale.take,king:lap.take,knight:scale.knightTake,bishop:scale.bishopTake,rook:scale.rookTake},
      rest:'F0',rounding:'ceil 0.1 mm',bounds,height,
      jump:{clip:knight.jump,samples:intervals+1,rounding:'ceil 1 mm + 1 mm',...measureJump(pieces,height)}
    }
  }finally{
    pieces.dispose(new Group())
  }
}
