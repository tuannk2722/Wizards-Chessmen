import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import * as T from 'three'
import {workDir} from '../scripts/m31-lock.mjs'
import {combatFixture} from './combat-fixture.mjs'
import {ShatterSystem} from '../study/shatter.js'
import {Match} from '../game/match.ts'
import {center} from '../game/marks.ts'
import {closestContact,encounter} from '../game/duel.ts'
import {loadCombat} from '../game/combat.ts'

const [take,name='physics']=process.argv.slice(2)
const dir=workDir(take)
assert.match(name,/^[a-z0-9_-]+$/i)
const {pieces,pack,board}=await combatFixture(dir)
const {delay,options}=pack.metadata
const contact=closestContact(options.far,3*Math.PI/4)
let system
const strike=ShatterSystem.prototype.strike
ShatterSystem.prototype.strike=function(...args){
  system=this
  return strike.apply(this,args)
}
const combat=await loadCombat(pack,pieces)
const camera=new T.PerspectiveCamera(36,1.4,.01,4)
camera.position.set(0,1,-.8)
camera.lookAt(0,0,0)
const game=new Match(encounter)
const tx=game.commit(game.position,{from:'b8',to:'e5'})
const {scene,group,feet}=board(tx)
const fight=combat.play(tx,scene,camera,group,feet)
const marker=.21+(contact.impactFrame+delay)/30
const update=t=>fight.update(t,{cinematic:false,muted:true,speed:1,volume:0},false)
update(marker-.01)
assert.equal(scene.getObjectByName('Shards').children.length,0)
assert.equal(system.steps,0)
const pawns={}
const stage=scene.getObjectByName('Queen × Knight')
system.world.forEachCollider(c=>{
  if(c.parent() || c.handle===system.floor.handle)return
  const at=stage.localToWorld(new T.Vector3().copy(c.translation()))
  const square=['d5','d4','e4'].find(s=>center(s).distanceTo(at.setY(0))<.006)
  assert.ok(square)
  pawns[square]={collider:c,hits:new Set()}
})
assert.deepEqual(Object.keys(pawns).sort(),['d4','d5','e4'])
assert.equal(system.floor.halfExtents().x,280)
assert.equal(system.movers.length,2)
let radius=0,steps=0
for(let i=0;i<504;i++){
  update(marker+i/360+1e-9)
  if(!system.world)break
  steps=system.steps
  assert.equal(steps,i)
  for(const [j,{body}] of system.live.entries()){
    const p=body.translation()
    radius=Math.max(radius,Math.hypot(p.x,p.z-contact.attackReach))
    for(const {collider,hits} of Object.values(pawns)){
      system.world.contactPair(collider,body.collider(0),m=>{
        for(let k=0;k<m.numContacts();k++)if(m.contactImpulse(k)>0)hits.add(j)
      })
    }
  }
}
update(marker+1.401)
assert.equal(system.world,null)
assert.equal(system.live.length,0)
assert.equal(scene.getObjectByName('Shards').children.length,0)
fight.stop()
assert.equal(game.position,tx.after)
const hits=Object.fromEntries(Object.entries(pawns).map(([s,p])=>[s,[...p.hits]]))
assert.ok(Object.values(hits).some(ids=>ids.length>0))
// The attack-local Z axis runs along the edge here. A test in the local
// frame, or only at render cadence, can miss an off-board excursion.
const edgeGame=new Match('6k1/8/8/8/8/6K1/8/Nq6 b - - 0 1')
const edgeTx=edgeGame.commit(edgeGame.position,{from:'b1',to:'a1'})
function edgeRun(stride){
  const {scene,group,feet}=board(edgeTx)
  const play=combat.play(edgeTx,scene,camera,group,feet)
  const hit=closestContact(options.straight,Math.PI*1.5)
  const retired=new Set()
  const v=new T.Vector3()
  for(let i=0;i<=180;i+=stride){
    play.update((hit.impactFrame-12)/30+i/360+1e-9,{cinematic:false,muted:true,speed:1,volume:0},false)
    assert.equal(system.steps,i)
    assert.equal(system.live.length,16)
    for(const [index,{body,mesh}] of system.live.entries()){
      assert.equal(body.isEnabled(),mesh.visible)
      if(!mesh.visible)retired.add(index)
      else{
        assert.ok(!retired.has(index))
        mesh.getWorldPosition(v)
        assert.ok(Math.max(Math.abs(v.x),Math.abs(v.z))<.28)
      }
    }
  }
  play.stop()
  assert.equal(system.world,null)
  assert.ok(retired.size>0)
  return [...retired].sort((a,b)=>a-b)
}
const retired=edgeRun(1)
assert.deepEqual(edgeRun(180),retired)
combat.dispose()
pieces.dispose(new T.Group())
const result={hits,steps,radius,retired}
await writeFile(new URL(name+'.json',dir),JSON.stringify(result,null,2),{flag:'wx'})
console.log(result)
