import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import RAPIER from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { Match } from '../game/match.ts'
import { center } from '../game/marks.ts'
import { isPawnFight, pawnPath, planPawnFight, pawnSlide } from '../game/pawnPath.ts'
import { breakPawn, prepareChips } from '../game/pawnBreak.ts'
import { createShot } from '../game/shot.ts'
import { attack, clip } from '../pawn/attack.ts'
import { hash, unpack } from '../scripts/glb.mjs'
import lock from '../../assets/m33a.json' with {type:'json'}

function game(line,fen){
  const match=new Match(fen)
  return line.split(' ').map(s=>{
    const tx=match.commit(match.position,{from:s.slice(0,2),to:s.slice(2)})
    assert.ok(tx,s)
    return tx
  }).at(-1)
}
const opening=game('e2e4 d7d5 e4d5')
const black=game('e2e4 d7d5 b1c3 d5e4')
const ep=game('e2e4 a7a6 e4e5 d7d5 e5d6')
const epBlack=game('a2a3 e7e5 a3a4 e5e4 d2d4 e4d3')
const epRight=game('d2d4 a7a6 d4d5 e7e5 d5e6')
const right=game('d2d4 e7e5 d4e5')
const inCheck=game('e4d5','k7/8/8/3p4/2K1P3/8/8/8 w - - 0 1')
const rim=game('b2a3','k7/8/8/8/8/p7/1P6/5K2 w - - 0 1')
const check=game('e4f5','8/8/6k1/5p2/4P3/8/8/5K2 w - - 0 1')
const crowd=game('e4d5','k7/8/2ppp3/2ppp3/2ppP3/8/8/5K2 w - - 0 1')
const crowdEp=game('e5d6','k7/8/2p1p3/2ppP3/2ppp3/8/8/5K2 w - d6 0 1')
const cases=[opening,black,ep,epBlack,epRight,right,inCheck,check,rim,crowd,crowdEp]
const V=T.Vector3
const up=new V(0,1,0)
const simple=attack([new V(0,0,-10)],59)
test('GAME-07 · Đúng ô tiếp xúc và ô đứng cuối, hai phe, chiếu và bắt qua đường',()=>{
  assert.ok(!isPawnFight(game('e2e4')))
  assert.ok(!isPawnFight(game('e2e4 d7d5 e4d5 d8d5')))
  for(const tx of cases){
    assert.ok(isPawnFight(tx))
    const plan=planPawnFight(tx),pose=pawnPath(plan,simple)
    const {target,finish,enPassant}=plan
    assert.ok(plan.start.equals(pose(0).position))
    assert.ok(target.equals(center(tx.move.to[0]+(enPassant?tx.move.from:tx.move.to)[1])))
    assert.ok(!tx.after.men.some(m=>m.id===plan.victim.id))
    assert.ok(pose(44).position.distanceTo(target.clone().setY(.059))<1e-9)
    assert.ok(pose(49).position.equals(target))
    assert.ok(pose(84).position.equals(target))
    if(enPassant){
      const mid=pose(pawnSlide.brake).position
      assert.ok(mid.distanceTo(target)>0 && mid.distanceTo(finish)>0)
      assert.ok(pose(pawnSlide.to).position.distanceTo(finish)<1e-9)
    }
    const end=pose(plan.duration*30)
    assert.ok(end.position.distanceTo(finish)<1e-9)
    assert.ok(end.rotation.angleTo(new T.Quaternion().setFromAxisAngle(up,plan.last))<1e-6)
  }
  assert.equal(check.after.check,'g6')
})
test('CAM-03 · Giữ cả đỉnh cung bật và đế trong khung, trả góc chơi sau đòn',()=>{
  for(const tx of cases)for(const aspect of [.85,1.7])for(const yaw of [0,Math.PI]){
    const plan=planPawnFight(tx),pose=pawnPath(plan,simple)
    const {start,target,duration}=plan
    const camera=new T.PerspectiveCamera(36,aspect,.01,4)
    camera.position.setFromSphericalCoords(2,.6,yaw)
    camera.lookAt(0,0,0)
    camera.updateMatrixWorld()
    const block=new T.BoxGeometry(.034,.059,.024).translate(0,.0295,0)
    const subjects=[new T.Mesh(block),new T.Mesh(block)]
    subjects[1].position.copy(target)
    const shot=createShot({camera,subjects,attacker:start,target,point:target.clone().setY(.059),
      bounds:new T.Box3().setFromCenterAndSize(target.clone().setY(.0295),new V(.034,.059,.024)),
      obstructing:new Set(),pieces:[],impactTime:44/30,approachTime:.4,flight:{top:.164,apexTime:38/30}})
    for(let i=0;i<duration*60;i++){
      const {position,rotation}=pose(i/2)
      subjects[0].position.copy(position)
      subjects[0].quaternion.copy(rotation)
      const view=shot.update(i/60,duration,true)
      for(const y of [0,.059]){
        const p=new V(0,y,0).applyQuaternion(rotation).add(position).project(view)
        assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1)
      }
    }
    assert.equal(shot.restore(),camera)
  }
})

// Geometry-only GLB reader for the real, hash-checked local assets. The
// node runner cannot decode embedded PNGs like the browser's GLTFLoader.
function model(file){
  const bytes=readFileSync(new URL('../../artifacts/m33a/r2/'+file,import.meta.url))
  assert.equal(hash(bytes),lock.sha256[file])
  const {doc,view}=unpack(bytes)
  const group=new T.Group()
  for(const node of doc.nodes){
    const part=new T.Group(),points=[]
    if(node.translation)part.position.fromArray(node.translation)
    part.name=node.name
    for(const p of doc.meshes[node.mesh].primitives){
      const a=doc.accessors[p.attributes.POSITION],b=view(a.bufferView)
      points.push(...new Float32Array(b.buffer,b.byteOffset,a.count*3))
    }
    const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3))
    part.add(new T.Mesh(geometry))
    group.add(part)
  }
  return group
}
test('PHYS-01–05 · GLB r2, ba tầng, mảnh ở mép bàn, quân kề, dừng và vượt marker',async()=>{
  await RAPIER.init()
  const pawn=model('pawn.glb').children[0]
  const chips=model('fracture/chips.glb'),parts=prepareChips(chips)
  const xyz=pawn.children[0].geometry.attributes.position
  const points=Array.from({length:xyz.count},(_,i)=>new V().fromBufferAttribute(xyz,i).multiplyScalar(1000))
  const height=Math.max(...points.map(p=>p.y))
  const strike=attack(points.filter(p=>p.y<8),height)
  const crown=points.find(p=>p.y===height)
  const {doc,view}=unpack(readFileSync(new URL('../../artifacts/m33a/r2/pawn.glb',import.meta.url)))
  const index=doc.accessors[doc.meshes[0].primitives[0].indices]
  assert.equal(index.componentType,5123)
  const data=view(index.bufferView)
  const indices=new Uint16Array(data.buffer,data.byteOffset,index.count)
  for(const tx of cases){
    const plan=planPawnFight(tx),pose=pawnPath(plan,strike)
    const point=crown.clone().applyAxisAngle(up,plan.defending).setY(0)
      .applyQuaternion(pose(clip.impact).rotation.invert())
    let gap=Infinity
    for(let i=0;i<indices.length;i+=3){
      const tri=new T.Triangle(points[indices[i]],points[indices[i+1]],points[indices[i+2]])
      gap=Math.min(gap,tri.closestPointToPoint(point,new V()).distanceTo(point))
    }
    assert.ok(gap<.01,tx.move.san+' · '+gap+' mm')
    const neighbours=plan.others.filter(o=>o.man.type==='p' && o.from.distanceTo(plan.target)<.15).map(o=>{
      const node=pawn.clone()
      node.position.copy(o.from).add(o.offset)
      node.rotation.y=o.angle
      return {node,position:node.position,angle:o.angle,box:new T.Box3().setFromObject(node)}
    })
    const start=()=>breakPawn(chips,parts,pose,plan.defending,new V(),neighbours)
    const state=()=>chips.children.map(o=>[o.visible,...o.position,...o.quaternion,...o.scale])
    const system=start()
    system.update(43.99)
    assert.equal(chips.visible,false)
    let deepest=0,lowest=0,inside=0,after
    for(let f=clip.impact;f<79;f+=.5){
      system.update(f)
      assert.ok(chips.visible)
      if(f===44){
        for(const {node,pivot} of parts){
          const point=pivot.clone().applyAxisAngle(up,plan.defending).multiplyScalar(.001).add(plan.target)
          assert.ok(node.position.distanceTo(point)<1e-7)
        }
      }
      if(f===49){
        after=state()
        system.update(f)
        assert.deepEqual(state(),after)
      }
      const {position,rotation}=pose(f)
      rotation.invert()
      const v=new V(),p=new V()
      for(const part of chips.children){
        if(!part.visible)continue
        const a=part.children[0].geometry.attributes.position
        for(let i=0;i<a.count;i++){
          v.fromBufferAttribute(a,i).multiplyScalar(part.scale.x).applyQuaternion(part.quaternion).add(part.position)
          lowest=Math.min(lowest,v.y)
          p.copy(v).sub(position).multiplyScalar(1000).applyQuaternion(rotation)
          inside=Math.max(inside,Math.min(p.y,14-Math.abs(p.x),9-Math.abs(p.z),48-p.y))
          for(const {box:{min,max}} of neighbours){
            deepest=Math.max(deepest,1000*Math.min(v.x-min.x,v.y-min.y,v.z-min.z,max.x-v.x,max.y-v.y,max.z-v.z))
          }
        }
      }
    }
    assert.ok(lowest>=-1e-7 && deepest<.1 && inside<.1,JSON.stringify({lowest,deepest,inside}))
    if(tx===rim)assert.ok(chips.children.some(o=>!o.visible))
    system.update(79)
    assert.ok(!chips.visible)
    system.dispose()
    const skipped=start()
    skipped.update(49)
    assert.deepEqual(state(),after)
    skipped.dispose()
  }
})
