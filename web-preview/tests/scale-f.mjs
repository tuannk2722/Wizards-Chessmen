// Verify the exact offline package, both armies and the full K01/K03 transition.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {loadPieces} from '../game/scaledPieces.ts'
import {bounds,planMotion} from '../game/motion.ts'
import {Match} from '../game/match.ts'
import {workDir} from '../scripts/m31-lock.mjs'
import {hash} from '../scripts/glb.mjs'
import scale from '../../assets/scale.json' with {type:'json'}
import review from '../../assets/scale-f.json' with {type:'json'}
import lap from '../../assets/characters/king/lap.json' with {type:'json'}

const dir=workDir(process.argv[2]??review.take)
const read=file=>readFile(new URL(file,dir))
for(const [path,expected] of Object.entries(review.files))
  assert.equal(hash(await read(path)),expected,path)
for(const [path,expected] of Object.entries(review.sha256))
  assert.equal(hash(await readFile(new URL('../../'+path,import.meta.url))),expected,path)
for(const [path,expected] of Object.entries(lap.sha256))
  assert.equal(hash(await readFile(new URL('../../artifacts/king-lap/'+lap.take+'/'+path,import.meta.url))),expected,path)

const manifest=JSON.parse(await read('manifest.json'))
assert.deepEqual(manifest.scale,scale)
assert.equal(manifest.kingTake,lap.take)
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({})
const data=JSON.parse((await read('models.js')).toString().slice('window.models='.length,-1))
const pieces=await loadPieces(async file=>{
  const bytes=Buffer.from(data[file],'base64')
  assert.equal(hash(bytes),manifest[file].sha256,file)
  return Uint8Array.from(bytes).buffer
})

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
  const {x,y,z}=box.max
  assert.ok(Math.max(Math.abs(x+box.min.x),Math.abs(z+box.min.z),Math.abs(box.min.y))<.001,man.name)
  return {x,z,d,r,h:y}
}
const measurements={}
for(const type of 'pnbrqk'){
  const value=measure(pieces.create(type,'w'))
  assert.deepEqual(value,measure(pieces.create(type,'b')))
  const limit=bounds[type]
  assert.ok(value.x<=limit.x && value.z<=limit.z && value.d<=limit.d,type)
  assert.ok(value.r<=scale.cellMm/2-2 && value.h<98,type)
  measurements[type]=value
}

const game=new Match()
const tx=game.commit(game.position,{from:'g1',to:'f3'})
const plan=planMotion(tx)
const rig=pieces.knight
rig.mount(pieces.create('n','w'))
const v=new T.Vector3()
let restZ
let lowRadius=0,bottom=Infinity,top=0,radius=0,horizontal=Infinity,minF=0,maxF=0
for(let f=0;f<=120;f++){
 const {jump,position}=plan.sample(plan.depart+plan.travel*f/120).find(p=>p.man.square==='g1')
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
     if(y<=.098 && r>lowRadius){lowRadius=r;minF=f}
     if(f/120>=.26 && f/120<=.74)horizontal=Math.min(horizontal,y)
     radius=Math.max(radius,r)
     bottom=Math.min(bottom,y)
     if(y>top){top=y;maxF=f}
   }
 })
}
assert.ok(lowRadius<.035 && bottom>=-1e-7 && radius<.056 && top<.227)
assert.ok(horizontal>.102)
console.log(JSON.stringify({measurements,jump:{lowRadius,bottom,top,radius,horizontal,minF,maxF}},null,2))
