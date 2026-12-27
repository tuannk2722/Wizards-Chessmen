import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { Match } from '../game/match.ts'
import { closestContact,encounter,isDuel,planDuel,travel } from '../game/duel.ts'
import { facing,planMotion } from '../game/motion.ts'
import { center,squares } from '../game/marks.ts'
import contact from '../../assets/animations/m32.json' with {type:'json'}
import headings from '../../assets/animations/m32-yaw.json' with {type:'json'}
import near from '../../assets/animations/m32-near.json' with {type:'json'}
import views from '../../assets/animations/m32-views.json' with {type:'json'}
import { slideTiming } from '../scripts/m2-sound.mjs'

test('M3.2 · Qxe5 is one legal transaction, then dxe5 removes the queen',()=>{
  const game=new Match(encounter)
  const before=game.position
  const tx=game.commit(before,{from:'b8',to:'e5'})
  assert.ok(isDuel(tx))
  assert.equal(tx.move.san,'Qxe5')
  assert.equal(tx.after.fen,'6k1/8/8/3pq3/3PP3/8/8/6K1 w - - 0 2')
  assert.equal(game.commit(before,{from:'b8',to:'e5'}),null)
  const {others}=planDuel(tx,contact.attackReach)
  assert.deepEqual(others.filter(m=>m.shift).map(m=>m.man.square),['d5'])
  const answer=game.commit(tx.after,{from:'d4',to:'e5'})
  assert.ok(!isDuel(answer))
  assert.equal(answer.move.san,'dxe5')
  assert.equal(answer.after.history.length,2)
  assert.equal(answer.after.men.find(m=>m.square==='e5').id,'d4')
})

test('T-13 · Aim in board space over legal ranks, files and diagonals of both colours',()=>{
  const seen=new Set()
  for(const color of ['b','w'])for(const from of squares)for(const to of squares){
    const dx=to.charCodeAt(0)-from.charCodeAt(0), dz=from[1]-to[1]
    if(from===to || dx && dz && Math.abs(dx)!==Math.abs(dz))continue
    const route=[color,Math.sign(dx),Math.sign(dz),Math.max(Math.abs(dx),Math.abs(dz))].join()
    if(seen.has(route))continue
    const opponent=color==='w'?'b':'w'
    const chess=new Chess()
    chess.clear()
    chess.put({type:'q',color},from)
    chess.put({type:'n',color:opponent},to)
    const enemy=squares.find(s=>!chess.get(s)&&!chess.isAttacked(s,color))
    chess.put({type:'k',color:opponent},enemy)
    const own=squares.find(s=>!chess.get(s)&&!chess.isAttacked(s,opponent)&&!chess.isAttacked(s,color))
    chess.put({type:'k',color},own)
    const game=new Match(chess.fen().replace(' w ',' '+color+' '))
    const tx=game.commit(game.position,{from,to})
    assert.ok(tx && isDuel(tx))
    const plan=planDuel(tx,contact.attackReach)
    const gap=plan.target.clone().sub(plan.attacker)
    if(Math.max(Math.abs(dx),Math.abs(dz))===1){
      assert.equal(plan.kind,dx && dz?'diagonal':'straight')
      assert.equal(plan.advance,0)
      assert.ok(plan.start.equals(plan.attacker))
      assert.ok(Math.abs(gap.length()*1000-Math.hypot(dx,dz)*70)<1e-6)
    }else{
      assert.equal(plan.kind,'far')
      assert.ok(plan.advance>0 && Math.abs(gap.length()*1000-contact.attackReach)<1e-6)
    }
    assert.ok(Math.abs(gap.x-Math.sin(plan.yaw)*gap.length())<1e-9)
    assert.ok(Math.abs(gap.z-Math.cos(plan.yaw)*gap.length())<1e-9)
    assert.equal(plan.final,facing(tx.after,tx.after.men.find(m=>m.square===to)))
    seen.add(route)
  }
  assert.equal(seen.size,112)
})

test('ANIM-04 · Keep the actual heading wherever the measured contacts allow it',()=>{
  for(const [kind,base] of Object.entries({far:contact,...near})){
    const choices=[base,...headings[kind]]
    for(const c of choices){
      assert.ok(Math.abs(Math.hypot(...c.impactDir)-1)<1e-5)
      const v=views[kind][c.knightYaw]
      assert.equal(v.views.length,28)
      assert.equal(v.probes.length,5)
      // At -0.01 frames the edge is still moving, faster on the diagonal.
      const motion=c.impactPoint.map((x,i)=>x-v.probes[3][i+1])
      assert.ok(Math.hypot(...motion)<.4)
      assert.ok(motion.reduce((sum,x,i)=>sum+x*c.impactDir[i],0)>.99*Math.hypot(...motion))
    }
    for(let deg=-360;deg<=360;deg++){
      const angle=deg*Math.PI/180
      const chosen=closestContact(choices,angle)
      const similarity=c=>Math.cos(c.knightYaw*Math.PI/180-angle)
      assert.ok(choices.every(c=>similarity(c)<=similarity(chosen)+1e-9))
    }
  }
  for(const [from,fen,expected] of [
    ['b8','1qB3k1/8/8/3pN3/3PP3/8/8/6K1',114],
    ['e6','6k1/8/4q3/3pN2K/3PP3/8/8/8',123],
    ['f5','6k1/8/8/4Nq2/3PP3/8/8/6K1',270],
    ['d6','6k1/8/3q4/3pN2K/3PP3/8/8/8',135],
  ]){
    const game=new Match(fen+' b - - 0 1')
    const plan=planDuel(game.commit(game.position,{from,to:'e5'}),contact.attackReach)
    const options=[near[plan.kind]??contact,...headings[plan.kind]]
    assert.equal(closestContact(options,plan.defending-plan.yaw).knightYaw,expected)
    if(from==='b8'){
      const bishop=plan.others.find(p=>p.man.square==='c8')
      assert.ok(bishop.shift.offset.length()>0)
      assert.equal(bishop.shift.yaw,bishop.initial)
    }
  }
})

test('FX-02 · Both slides stop on the original sample and do not reverse',()=>{
  const {slides}=slideTiming(contact.attackReach)
  for(const slide of slides){
    assert.equal(Math.round((slide.to-slide.from)*1600)+slide.offset,62813)
    let prev=0
    for(let f=slide.from-1;f<=slide.to+1;f+=.01){
      const progress=travel(f,slide)
      assert.ok(progress>=prev && progress<=1)
      prev=progress
    }
    assert.equal(prev,1)
  }
})

test('ANIM-04 · Keep heading through arrival and face the true threat, including promotion and castling',()=>{
  const fixture='7B/8/8/R3B1k1/8/8/8/4K3 w - - 0 1'
  for(const [fen,from,to,threat,promotion] of [
    [fixture,'h8','f6','f6'],
    [fixture,'e5','d4','a5'],
    [fixture,'e5','f6','f6'],
    ['6k1/8/8/8/8/b7/7P/K7 b - - 0 1','a3','b2','b2'],
    ['4k3/8/8/8/8/8/4N3/K3R3 w - - 0 1','e2','c3','e1'],
    ['1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1','a7','b8','b8','q'],
    ['5k2/8/8/8/8/8/8/R3K2R w KQ - 0 1','e1','g1','f1'],
  ]){
    const game=new Match(fen)
    const tx=game.commit(game.position,{from,to,promotion})
    assert.ok(tx?.after.checkers.includes(threat),from+to)
    const {after,before}=tx, plan=planMotion(tx)
    const king=after.men.find(m=>m.square===after.check)
    const heading=(s,t)=>{
      const d=center(t).sub(center(s))
      return Math.atan2(d.x,d.z)
    }
    assert.ok(Math.cos(facing(after,king)-heading(king.square,threat))>1-1e-8)
    for(const s of [from,king.square]){
      const man=before.men.find(m=>m.square===s)
      const initial=facing(before,man)
      const target=after.men.find(m=>m.id===man.id)
      const end=center(target.square)
      const sample=t=>plan.sample(t).find(p=>p.man===man)
      for(let i=0;i<=60;i++)
        assert.ok(Math.cos(sample(plan.arrived*i/60).yaw-initial)>1-1e-8,s+' turned during travel')
      for(let i=0;i<=20;i++)
        assert.ok(sample(plan.arrived+(plan.duration-plan.arrived)*i/20).position.distanceTo(end)<1e-8)
      assert.ok(Math.cos(sample(plan.duration).yaw-facing(after,target))>1-1e-8)
    }
  }
})
