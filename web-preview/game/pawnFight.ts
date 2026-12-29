import * as T from 'three'
import type { Targets } from './fracture.ts'
import contact from '../../assets/animations/scale-pawn.json' with {type:'json'}
import { attack,clip } from '../pawn/attack.ts'
import type { loadPieces } from './scaledPieces.ts'
import type { Transaction } from './match.ts'
import type { Playback } from './duelAudio.ts'
import { turn } from './duel.ts'
import { createShot } from './shot.ts'
import { planPawnFight, pawnPath, pawnSlide } from './pawnPath.ts'
import { breakPawn } from './pawnBreak.ts'
import { pawnDust } from './pawnDust.ts'

export { isPawnFight,planPawnFight,pawnSlide } from './pawnPath.ts'
type Pieces=Awaited<ReturnType<typeof loadPieces>>
type Camera=T.PerspectiveCamera|T.OrthographicCamera
const ease=T.MathUtils.smoothstep

export function loadPawnFight(targets:Targets,pieces:Pieces){
  const template=pieces.create('p','w').children[0] as T.Mesh
  const xyz=template.geometry.attributes.position
  const points=Array.from({length:xyz.count},(_,i)=>
    new T.Vector3().fromBufferAttribute(xyz,i).multiply(template.scale).add(template.position).multiplyScalar(1000))
  const height=Math.max(...points.map(p=>p.y))
  const sole=points.filter(p=>p.y<8*template.scale.y)
  const strikes={p:attack(sole,height),q:attack(sole,contact.crown[1])}
  const stage=new T.Group(),dust=pawnDust(stage)
  const zero=new T.Vector3()
  let system:ReturnType<typeof breakPawn>|undefined
  function clear(){
    stage.removeFromParent()
    for(const target of Object.values(targets))target.chips.removeFromParent()
    system?.dispose()
    system=undefined
  }
  function warm(scene:T.Scene,gl:T.WebGLRenderer){
    const camera=new T.PerspectiveCamera(40,1,.01,1)
    camera.position.set(.1,.18,.32)
    camera.lookAt(0,.04,0)
    for(const type of ['p','q'] as const){
      const target=targets[type]
      if(!target)continue
      const {chips,parts}=target,strike=strikes[type]
      const model=pieces.create(type,'w')
      target.dress(model,'w')
      stage.add(chips)
      try{
        system=breakPawn(chips,parts,frame=>{
          const {position,rotation}=strike.pose(frame)
          return {position:position.multiplyScalar(.001),rotation}
        },0,zero,[])
        system.update(50)
        dust.update(50,height,zero,zero,camera)
        stage.name='Warmup'
        scene.add(stage)
        gl.shadowMap.needsUpdate=true
        gl.compile(stage,camera,scene)
        gl.render(scene,camera)
      }finally{
        clear()
        gl.clear()
      }
    }
  }

  function play(tx:Transaction,scene:T.Scene,camera:Camera,group:T.Group,contacts:T.Group){
    clear()
    const plan=planPawnFight(tx)
    const type=plan.victim.type
    if(type!=='p' && type!=='q')throw Error('Sai mục tiêu')
    const fracture=targets[type]!
    const {chips,parts}=fracture,strike=strikes[type]
    const pose=pawnPath(plan,strike)
    const hit=type==='q'?new T.Vector3().fromArray(contact.crown):new T.Vector3(0,height,0)
    stage.name=type==='q'?'Pawn × Queen':'Pawn × Pawn'
    stage.add(chips)
    const {start,target,enPassant,duration}=plan
    const piece=(id:string)=>group.children.find(o=>o.userData.id===id)!
    const foot=(square:string)=>contacts.children.find(o=>o.userData.at===square) as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
    const pawn=piece(plan.pawn.id),victim=piece(plan.victim.id)
    const pawnFoot=foot(plan.pawn.square),victimFoot=foot(plan.victim.square)
    fracture.dress(victim,plan.victim.color)
    const others=plan.others.map(o=>({...o,node:piece(o.man.id),foot:foot(o.man.square),
      position:o.from.clone().add(o.offset)}))
    system=breakPawn(chips,parts,pose,plan.defending,type==='p'?victim.children[0].position:zero,others)
    chips.visible=false
    dust.update(0,hit.y,start,target,camera)
    scene.add(stage)
    const shot=createShot({camera,subjects:[pawn,victim],attacker:start,target,point:hit.clone()
        .applyAxisAngle(new T.Vector3(0,1,0),plan.defending).multiplyScalar(.001).add(target),
      bounds:new T.Box3().setFromObject(victim),obstructing:new Set(),pieces:others.map(o=>o.node),
      impactTime:clip.impact/clip.fps,approachTime:.4,
      flight:{top:(strike.peak+height)*.001,apexTime:clip.apex/clip.fps}})

    function update(seconds:number,settings:Playback,_paused:boolean){
      const frame=Math.min(duration,seconds)*clip.fps
      const {position,rotation}=pose(frame)
      pawn.position.copy(position)
      pawn.quaternion.copy(rotation)
      pawnFoot.position.copy(position).y=.0001
      pawnFoot.material.opacity=Math.max(0,1-position.y/.025)
      victim.rotation.y=turn(plan.resting,plan.defending,ease(frame,4,20))
      victim.visible=victimFoot.visible=frame<clip.impact
      system!.update(frame)
      const open=ease(frame,0,6)-ease(frame,79,84)
      const face=enPassant ? ease(frame,pawnSlide.to+1,pawnSlide.to+9) : ease(frame,60,73)
      for(const {node,foot,from,offset,initial,angle,final} of others){
        node.position.copy(from).addScaledVector(offset,open)
        node.rotation.y=turn(turn(initial,angle,ease(frame,0,6)),final,face)
        foot.position.copy(node.position).y=.0001
      }
      const view=shot.update(seconds,duration,settings.cinematic)
      for(const {node,foot} of others)foot.visible=shot.shadow(node)
      dust.update(frame,hit.y,start,target,view)
      return view
    }
    function stop(){
      const view=shot.restore()
      clear()
      // The board reuses the attacker's Object3D after a skip. Reset every
      // Euler component, including tilt during takeoff and an inverted yaw.
      pawn.rotation.set(0,plan.last,0)
      pawn.position.copy(plan.finish)
      pawnFoot.material.opacity=1
      victim.rotation.y=plan.resting
      victim.visible=victimFoot.visible=true
      for(const {node,foot,from,final} of others){
        node.position.copy(from)
        node.rotation.y=final
        foot.visible=true
        foot.position.copy(from).y=.0001
      }
      return view
    }
    return {update,stop,shot,duration,enPassant,attack:'squash' as const}
  }
  function dispose(){
    clear()
    dust.dispose()
  }
  return {play,clear,warm,dispose}
}
