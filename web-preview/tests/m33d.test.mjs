import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Chess } from 'chess.js'
import { Group,Matrix4,MeshStandardMaterial,Quaternion,Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { ShatterSystem } from '../study/shatter.js'
import { fracture,sweptParts } from '../game/fracture.ts'
import { Match } from '../game/match.ts'
import { center,squares } from '../game/marks.ts'
import { pairing } from '../game/pairs.ts'
import { planMotion } from '../game/motion.ts'
import { planDuel,planThrone } from '../game/duel.ts'
import headings from '../../assets/animations/scale-knight.json' with {type:'json'}
import { planPawnFight,pawnPath } from '../game/pawnPath.ts'
import { breakPawn } from '../game/pawnBreak.ts'
import { attack,clip } from '../pawn/attack.ts'
import contacts from '../../assets/animations/scale-pawn.json' with {type:'json'}
import { hash } from '../scripts/glb.mjs'
import pawn from '../../assets/m33a.json' with {type:'json'}
import queen from '../../assets/animations/m33c-queen.json' with {type:'json'}

// Each placement has both kings and can be played through Match. Exclude
// illegal back-rank pawns and positions already checking the opponent.
function make(actor,victim,color,from,to,promotion){
  const chess=new Chess()
  chess.clear()
  const enemy=color==='w'?'b':'w'
  const put=(type,color,s)=>assert.ok(chess.put({type,color},s))
  put(actor,color,from)
  put(victim,enemy,to)
  put('p',color,color==='w'?'h2':'h7')
  const free=side=>squares.find(s=>!chess.get(s) && !chess.isAttacked(s,side))
  put('k',enemy,free(color))
  if(actor!=='k')put('k',color,free(enemy))
  const game=new Match(chess.fen().replace(' w ',' '+color+' '))
  const before=game.position,step={from,to,promotion}
  const tx=game.commit(before,step)
  assert.ok(tx,JSON.stringify({actor,victim,step,fen:before.fen}))
  assert.equal(game.commit(before,step),null)
  assert.equal(tx.after.history.length,1)
  assert.equal(tx.after.men.length,before.men.length-1)
  assert.equal(tx.after.men.find(m=>m.square===to).id,from)
  return tx
}

test('T-13 · two sides, all 30 pairs, corners, edges, diagonal, near and far',()=>{
  const measured=new Set(['qn','qp','pp','pq'])
  const routes={k:['d4e5','b2a3'],n:['d4f5','b1a3'],p:['d4e5','b2a3'],
    b:['d4e5','f2a7'],r:['d4e4','a1a7'],q:['d4e5','d4e4','a1a7','f2a7']}
  let total=0,special=0
  for(const color of ['w','b'])for(const [actor,paths] of Object.entries(routes)){
    for(const victim of 'qrbnp')for(const path of paths){
      const step=color==='w'?path:path.replace(/\d/g,n=>9-n)
      const tx=make(actor,victim,color,step.slice(0,2),step.slice(2))
      const pair=pairing(tx)
      const fallback=planMotion(tx)
      const final=fallback.sample(fallback.duration).filter(m=>m.visible)
      assert.equal(final.length,tx.after.men.length)
      for(const {man,position} of final)
        assert.ok(position.distanceTo(center(tx.after.men.find(m=>m.id===man.id).square))<1e-8)
      assert.equal(!!pair,measured.has(actor+victim))
      total++
      if(!pair)continue
      assert.equal(pair.target,victim)
      assert.equal(pair.attack,actor==='p'?'squash':'throne')
      special++
      if(actor==='p'){
        assert.equal(planPawnFight(tx).victim.type,victim)
      }else{
        const {plan,selected:hit,heading}=planThrone(tx,headings,contacts.thronePawn)
        const kind=path==='d4e5'?'diagonal':path==='d4e4'?'straight':'far'
        const reach=kind==='diagonal'?70*Math.SQRT2:kind==='straight'?70:victim==='n'?76:69
        assert.equal(plan.kind,kind)
        assert.ok(Math.abs(plan.target.distanceTo(plan.attacker)*1000-reach)<1e-6)
        assert.ok(Math.abs(hit.attackReach-reach)<1e-6)
        if(victim==='n'){
          const score=deg=>Math.cos(deg*Math.PI/180+plan.yaw-plan.defending)
          assert.ok(headings[kind].includes(hit))
          assert.equal(heading,hit.knightYaw)
          assert.ok(headings[kind].every(c=>score(c.knightYaw)<=score(heading)+1e-9))
        }else{
          assert.equal(hit,contacts.thronePawn[kind])
          assert.equal(heading,180)
        }
        assert.ok(hit.impactFrame>93 && hit.impactFrame<95)
        assert.equal(hit.visibility.probes.length,5)
        assert.ok(hit.visibility.views.every(row=>row.length===12 && row.every(Number.isFinite)))
      }
    }
  }
  assert.equal(total,140)
  assert.equal(special,24)
})

test('T-10 · a capturing pawn strikes before promotion, a promoted queen uses the throne',()=>{
  for(const promotion of 'qrbn')for(const side of ['w','b']){
    const tx=make('p','q',side,...side==='w'?['b7','a8']:['b2','a1'],promotion)
    assert.equal(pairing(tx).attack,'squash')
    assert.equal(planPawnFight(tx).pawn.type,'p')
    assert.equal(tx.after.men.find(m=>m.id===tx.move.from).type,promotion)
  }
  const game=new Match('7k/1P6/8/8/1p6/8/8/6K1 w - - 0 1')
  function move(from,to,promotion){
    return game.commit(game.position,{from,to,promotion})
  }
  move('b7','b8','q')
  move('h8','g7')
  const tx=move('b8','b4')
  assert.equal(pairing(tx).attack,'throne')
  assert.equal(planDuel(tx,69).queen.id,'b7')
})

async function load(file,expected){
  const bytes=await readFile(new URL('../../artifacts/'+file,import.meta.url))
  assert.equal(hash(bytes),expected)
  return (await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')).scene
}

test('PHYS · crown, throne and stone during crush, skipped frames, board edge and restart',async()=>{
  await RAPIER.init()
  globalThis.self=globalThis
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
  const bytes=await readFile(new URL('../../artifacts/m33c/'+queen.take+'/queen.glb',import.meta.url))
  assert.equal(hash(bytes),queen.sha256)
  const {chips,parts,dispose}=await fracture(new Uint8Array(bytes).buffer,'q')
  const block=await load('m33a/'+pawn.take+'/pawn.glb',pawn.sha256['pawn.glb'])
  const xyz=block.children[0].geometry.attributes.position
  const sole=Array.from({length:xyz.count},(_,i)=>new Vector3().fromBufferAttribute(xyz,i).multiplyScalar(1000))
  const strike=attack(sole.filter(p=>p.y<8),contacts.crown[1])
  const up=new Vector3(0,1,0)
  for(const [from,to,color] of [['c4','d5','w'],['b2','a3','w'],['c5','d4','b'],['e5','d4','b']]){
    const tx=make('p','q',color,from,to)
    const plan=planPawnFight(tx),pose=pawnPath(plan,strike)
    const start=()=>breakPawn(chips,parts,pose,plan.defending,new Vector3(),[])
    const state=()=>parts.map(({node})=>[node.visible,...node.position,...node.quaternion,...node.scale])
    const system=start()
    system.update(43.99)
    assert.ok(!chips.visible)
    system.update(44)
    assert.equal(parts.filter(p=>p.node.name.startsWith('Throne')).length,6)
    for(const {node,pivot} of parts){
      const point=pivot.clone().applyAxisAngle(up,plan.defending).multiplyScalar(.001).add(plan.target)
      assert.ok(node.position.distanceTo(point)<1e-7)
    }
    assert.equal(pose(clip.impact).position.y,contacts.crown[1]*.001)
    let lowest=0,inside=0,atLand
    const v=new Vector3(),local=new Vector3()
    for(let i=1;i<=69;i++){
      const f=44+i*.5
      system.update(f)
      if(f===49)atLand=state()
      const {position,rotation}=pose(f)
      rotation.invert()
      for(const {node} of parts){
        if(!node.visible)continue
        const attr=node.children[0].geometry.attributes.position
        for(let j=0;j<attr.count;j++){
          v.fromBufferAttribute(attr,j).multiplyScalar(node.scale.x).applyQuaternion(node.quaternion).add(node.position)
          lowest=Math.min(lowest,v.y)
          local.copy(v).sub(position).multiplyScalar(1000).applyQuaternion(rotation)
          inside=Math.max(inside,Math.min(local.y,14-Math.abs(local.x),9-Math.abs(local.z),48-local.y))
        }
      }
    }
    if(to==='a3')assert.ok(parts.some(p=>!p.node.visible))
    system.update(79)
    assert.ok(!chips.visible)
    system.dispose()
    const replay=start()
    replay.update(49)
    assert.deepEqual(state(),atLand)
    replay.dispose()
    console.log(from,to,{lowest,inside})
    assert.ok(lowest>=-1e-7 && inside<.1)
  }
  dispose()
})

test('PHYS · shared pawn cells in a rotated throne stage retire at the real board edge',async()=>{
  globalThis.self=globalThis
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
  const file='fracture/chips.glb'
  const bytes=await readFile(new URL('../../artifacts/m33a/'+pawn.take+'/'+file,import.meta.url))
  assert.equal(hash(bytes),pawn.sha256[file])
  const target=await fracture(new Uint8Array(bytes).buffer,'p')
  const parts=sweptParts(target),scene=new Group()
  const hit=contacts.thronePawn.far
  const point=new Vector3().fromArray(hit.impactPoint),dir=new Vector3().fromArray(hit.impactDir)
  const pose=new Matrix4().makeRotationY(Math.PI).setPosition(0,0,hit.attackReach)
  // From e4 to h7 the impulse points out over the h-file.
  const tx=make('q','p','w','e4','h7')
  const plan=planDuel(tx,hit.attackReach)
  const rotation=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-plan.yaw)
  const origin=new Vector3(0,-3,0).addScaledVector(plan.attacker,-1000).applyQuaternion(rotation)
  const system=await ShatterSystem.create({scene,center:origin,rotation,edge:280})
  system.prepare(parts)
  const material=new MeshStandardMaterial()
  const strike=()=>{
    system.strike({root:new Group(),parts,surface:material,fracture:material,pose},point,dir)
    system.floor.setHalfExtents(new Vector3(280,3,280))
  }
  const sample=()=>system.live.map(({mesh})=>[mesh.visible,mesh.scale.x])
  strike()
  assert.equal(system.live.length,12)
  const inverse=rotation.clone().invert(),p=new Vector3()
  let retired=0
  for(let i=1;i<=90;i++){
    system.update(i/360)
    for(const {mesh} of system.live){
      p.copy(mesh.position).sub(origin).applyQuaternion(inverse)
      if(mesh.visible)assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))<280)
    }
    const outside=system.live.filter(part=>!part.mesh.visible).length
    for(const {body,mesh} of system.live)if(!mesh.visible){
      assert.equal(body.isEnabled(),false)
      assert.equal(mesh.scale.x,0)
    }
    assert.ok(outside>=retired)
    retired=outside
  }
  assert.ok(retired>0)
  const end=sample()
  strike()
  system.update(.25)
  assert.deepEqual(sample(),end)
  system.clear()
  assert.equal(scene.children.length,0)
  material.dispose()
  for(const part of parts){part.skin.dispose();part.cut.dispose()}
  target.dispose()
})
