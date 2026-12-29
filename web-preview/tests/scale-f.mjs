// Verify the exact offline package, both armies and the full K01/K03 transition.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {loadPieces} from '../game/scaledPieces.ts'
import {bounds,planMotion} from '../game/motion.ts'
import metrics from '../game/motionMetrics.json' with {type:'json'}
import {Match} from '../game/match.ts'
import {source as sourceLock,verifyRuntime,gameDir,runtime} from '../scripts/m31-lock.mjs'
import {hash,unpack} from '../scripts/glb.mjs'
import scale from '../../assets/scale.json' with {type:'json'}
import archive from '../../assets/scale-f.json' with {type:'json'}

const take=process.argv[2]??runtime.take
const dir=gameDir(take)
const read=file=>readFile(new URL(file,dir))
const manifest=await verifyRuntime(take)
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({})
const data=JSON.parse((await read('models.js')).toString().slice('window.models='.length,-1))
const used=new Set()
const pieces=await loadPieces(async file=>{
  used.add(file)
  const bytes=Buffer.from(data[file],'base64')
  assert.equal(hash(bytes),manifest[file].sha256,file)
  return Uint8Array.from(bytes).buffer
})
const extra=['board.glb','move.f32','pawn.f32','fracture/chips.glb','fracture/queen.glb']
assert.deepEqual(Object.keys(data).filter(k=>!k.endsWith('.sha256')).sort(),[...used,...extra].sort())
for(const file of extra){
  const bytes=Buffer.from(data[file],'base64')
  assert.equal(hash(bytes),manifest[file].sha256,file)
  if(file!=='board.glb')assert.equal(data[file+'.sha256'],manifest[file].sha256,file)
}
const king=unpack(Buffer.from(data['lap.glb'],'base64'))
const raw=Object.keys(archive.sha256).find(file=>file.endsWith('/lap.glb'))
const source=unpack(await readFile(new URL('../../'+raw,import.meta.url)))
assert.equal(king.doc.meshes.length,12)
for(const key of ['scenes','nodes','meshes','accessors'])assert.deepEqual(king.doc[key],source.doc[key])
for(const i of source.doc.bufferViews.keys())assert.ok(king.view(i).equals(source.view(i)))
const original=await readFile(new URL('../../artifacts/m31/'+sourceLock.pieces+'/king.glb',import.meta.url))
assert.equal(hash(original),sourceLock.inputs['king.glb'])
const palette=unpack(original)
for(const key of ['materials','textures','samplers'])assert.deepEqual(king.doc[key],palette.doc[key])
assert.equal(king.doc.images.length,palette.doc.images.length)
for(const [i,image] of palette.doc.images.entries()){
  const copy=king.doc.images[i]
  assert.deepEqual(copy,{...image,bufferView:source.doc.bufferViews.length+i})
  assert.ok(king.view(copy.bufferView).equals(palette.view(image.bufferView)))
}

function measure(man){
  const box=new T.Box3(),v=new T.Vector3()
  let d=0,r=0
  man.updateMatrixWorld(true)
  for(const mesh of man.children){
    const a=mesh.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrix).multiplyScalar(1000)
      box.expandByPoint(v)
      d=Math.max(d,Math.abs(v.x)+Math.abs(v.z))
      r=Math.max(r,Math.hypot(v.x,v.z))
    }
  }
  const {min,max}=box
  assert.ok(Math.max(Math.abs(max.x+min.x),Math.abs(max.z+min.z),Math.abs(min.y))<.001,man.name)
  return {x:Math.max(max.x,-min.x),z:Math.max(max.z,-min.z),d,r,h:max.y}
}
const measurements={}
for(const type of 'pnbrqk'){
  const value=measure(pieces.create(type,'w'))
  assert.deepEqual(value,measure(pieces.create(type,'b')))
  assert.deepEqual(bounds[type],metrics.bounds[type])
  for(const [axis,actual] of Object.entries({...value,turned:value.r*Math.SQRT2})){
    const slack=bounds[type][axis]-actual
    assert.ok(slack>=0 && slack<.1,type+' '+axis+' '+slack)
  }
  // Regression threshold for F only.
  assert.ok(value.r<=scale.cellMm/2-2,type)
  measurements[type]=value
}
assert.equal(metrics.height,Math.ceil(Math.max(...Object.values(measurements).map(v=>v.h))))

const game=new Match()
const tx=game.commit(game.position,{from:'g1',to:'f3'})
const plan=planMotion(tx)
const rig=pieces.knight
rig.mount(pieces.create('n','w'))
const v=new T.Vector3()
let restZ
let lowRadius=0,bottom=Infinity,top=0,radius=0,horizontal=Infinity,minF=0,maxF=0
const intervals=metrics.jump.samples-1
assert.ok(intervals>=120)
for(let f=0;f<=intervals;f++){
 const {jump,position}=plan.sample(plan.depart+plan.travel*f/intervals).find(p=>p.man.square==='g1')
 rig.sample(jump.frame,jump.weight)
 const z=rig.model.getObjectByName('KnightRoot').position.z
 restZ??=z
 assert.ok(Math.abs(z-restZ)<1e-8)
 rig.model.updateMatrixWorld(true)
 rig.model.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return
   mesh.skeleton.update()
   for(let i=0;i<mesh.geometry.attributes.position.count;i++){
     mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
     const r=Math.hypot(v.x,v.z), y=v.y+position.y
     if(y<=metrics.height/1000 && r>lowRadius){lowRadius=r;minF=f}
     if(f/intervals>=.26 && f/intervals<=.74)horizontal=Math.min(horizontal,y)
     radius=Math.max(radius,r)
     bottom=Math.min(bottom,y)
     if(y>top){top=y;maxF=f}
   }
 })
}
assert.ok(lowRadius<scale.cellMm/2000 && bottom>=-1e-7 && horizontal>metrics.height/1000)
assert.equal(metrics.jump.radius,Math.ceil(1000*radius)+1)
assert.equal(metrics.jump.top,Math.ceil(1000*top)+1)
assert.ok(horizontal>.102)
pieces.dispose(new T.Group())
console.log(JSON.stringify({measurements,jump:{lowRadius,bottom,top,radius,horizontal,minF,maxF}},null,2))
