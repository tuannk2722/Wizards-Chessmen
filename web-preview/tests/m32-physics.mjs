import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import * as T from 'three'
import {workDir} from '../scripts/m31-lock.mjs'
import {loadPieces} from '../scripts/m31-pieces.ts'
import {ShatterSystem} from '../study/shatter.js'
import {Match} from '../game/match.ts'
import {center} from '../game/marks.ts'
import {closestContact,encounter} from '../game/duel.ts'
import {loadCombat} from '../game/combat.ts'

// Exercise the actual combat path on CPU. Only texture decoding and the dust
// canvas are stubbed. Observe Rapier here, without shipping a debug API.
globalThis.self=globalThis
globalThis.window=globalThis
Uint8Array.fromBase64??=value=>Uint8Array.from(Buffer.from(value,'base64'))
globalThis.createImageBitmap=async()=>({})
globalThis.document={createElement:()=>({getContext:()=>({
  createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})}
const [take,name='physics']=process.argv.slice(2)
const dir=workDir(take)
assert.match(name,/^[a-z0-9_-]+$/i)
const data=async file=>{
  const raw=await readFile(new URL(file,dir),'utf8')
  return JSON.parse(raw.slice(raw.indexOf('=')+1,-1))
}
const models=await data('models.js')
const pieces=await loadPieces(async file=>Uint8Array.fromBase64(models[file]).buffer)
const pack=await data('combat.js')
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
const scene=new T.Scene(), group=new T.Group(), shadows=new T.Group()
scene.add(group,shadows)
const game=new Match(encounter)
const tx=game.commit(game.position,{from:'b8',to:'e5'})
for(const man of tx.before.men){
  const model=pieces.create(man.type,man.color)
  model.userData.id=man.id
  model.position.copy(center(man.square))
  group.add(model)
  const foot=new T.Group()
  foot.userData.at=man.square
  shadows.add(foot)
}
const fight=combat.play(tx,scene,camera,group,shadows)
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
const result={hits,steps,radius}
await writeFile(new URL(name+'.json',dir),JSON.stringify(result,null,2),{flag:'wx'})
console.log(result)
