import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { attack,clip } from '../pawn/attack.ts'
import type { loadPieces } from '../scripts/m31-pieces.ts'
import type { Transaction } from './match.ts'
import type { Playback } from './duelAudio.ts'
import { turn } from './duel.ts'
import { createShot } from './shot.ts'
import { planPawnFight, pawnPath, pawnSlide } from './pawnPath.ts'
import { breakPawn, prepareChips } from './pawnBreak.ts'
import { freshStone, pawnDust } from './pawnDust.ts'

export { isPawnFight,planPawnFight,pawnSlide } from './pawnPath.ts'
type Pieces=Awaited<ReturnType<typeof loadPieces>>
type Camera=T.PerspectiveCamera|T.OrthographicCamera
const ease=T.MathUtils.smoothstep

export async function loadPawnFight(bytes:ArrayBuffer,pieces:Pieces){
  const [{scene:chips}]=await Promise.all([new GLTFLoader().parseAsync(bytes,''),RAPIER.init()])
  const parts=prepareChips(chips)
  const template=pieces.create('p','w').children[0] as T.Mesh
  const xyz=template.geometry.attributes.position
  const points=Array.from({length:xyz.count},(_,i)=>
    new T.Vector3().fromBufferAttribute(xyz,i).add(template.position).multiplyScalar(1000))
  const height=Math.max(...points.map(p=>p.y))
  const strike=attack(points.filter(p=>p.y<8),height)
  const fresh=freshStone(),stage=new T.Group()
  const dust=pawnDust(stage)
  stage.add(chips)
  chips.name='PawnShards'
  stage.name='Pawn × Pawn'
  const skin:T.Mesh[]=[]
  const originals=new Set<T.MeshStandardMaterial>()
  chips.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    originals.add(o.material)
    if(o.material.name==='Fresh')o.material=fresh
    else skin.push(o)
  })
  // The exterior reuses the exact board material, including the side tint.
  for(const m of originals){
    for(const map of [m.map,m.normalMap,m.roughnessMap])map?.dispose()
    m.dispose()
  }
  let system:ReturnType<typeof breakPawn>|undefined
  function clear(){
    stage.removeFromParent()
    system?.dispose()
    system=undefined
  }
  function warm(scene:T.Scene,gl:T.WebGLRenderer){
    const camera=new T.PerspectiveCamera(40,1,.01,1)
    camera.position.set(.1,.18,.32)
    camera.lookAt(0,.04,0)
    const zero=new T.Vector3()
    try{
      for(const m of skin)m.material=template.material
      system=breakPawn(chips,parts,frame=>{
        const {position,rotation}=strike.pose(frame)
        return {position:position.multiplyScalar(.001),rotation}
      },0,template.position,[])
      system.update(50)
      dust.update(50,height,zero,zero,camera)
      stage.name='Warmup'
      scene.add(stage)
      gl.shadowMap.needsUpdate=true
      gl.compile(stage,camera,scene)
      gl.render(scene,camera)
    }finally{
      clear()
      stage.name='Pawn × Pawn'
      gl.clear()
    }
  }

  function play(tx:Transaction,scene:T.Scene,camera:Camera,group:T.Group,contacts:T.Group){
    clear()
    const plan=planPawnFight(tx),pose=pawnPath(plan,strike)
    const {start,target,enPassant,duration}=plan
    const piece=(id:string)=>group.children.find(o=>o.userData.id===id)!
    const foot=(square:string)=>contacts.children.find(o=>o.userData.at===square) as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
    const pawn=piece(plan.pawn.id),victim=piece(plan.victim.id)
    const pawnFoot=foot(plan.pawn.square),victimFoot=foot(plan.victim.square)
    const surface=victim.children[0] as T.Mesh
    for(const m of skin)m.material=surface.material
    fresh.color.set(plan.victim.color==='w'?0xffe8bb:0xb95149)
    const others=plan.others.map(o=>({...o,node:piece(o.man.id),foot:foot(o.man.square),
      position:o.from.clone().add(o.offset)}))
    system=breakPawn(chips,parts,pose,plan.defending,surface.position,others)
    chips.visible=false
    dust.update(0,height,start,target,camera)
    scene.add(stage)
    const shot=createShot({camera,attacker:start,target,point:target.clone().setY(height*.001),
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
      const view=shot.update(seconds,duration,settings.cinematic,position)
      for(const {node,foot} of others)foot.visible=shot.shadow(node)
      dust.update(frame,height,start,target,view)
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
    return {update,stop,shot,duration,enPassant}
  }
  function dispose(){
    clear()
    dust.dispose()
    chips.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    fresh.map?.dispose()
    fresh.dispose()
  }
  return {play,clear,warm,dispose}
}
