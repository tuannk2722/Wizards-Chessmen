import { MathUtils, Quaternion, Vector3 } from 'three'
import { attack, clip, origin, target as end } from '../pawn/attack.ts'
import { travel, turn } from './duel.ts'
import { pairing } from './pairs.ts'
import contact from '../../assets/animations/scale-pawn.json' with {type:'json'}
import { center } from './marks.ts'
import { facing, planMotion } from './motion.ts'
import type { Transaction } from './match.ts'

const {smoothstep}=MathUtils
const up=new Vector3(0,1,0)
const forward=end.clone().sub(origin).normalize()
const reach=origin.distanceTo(end)
export const pawnSlide={from:clip.end,brake:91,to:96}

export function isPawnFight(tx:Transaction) {
  return pairing(tx)?.attack==='squash'
}

export function planPawnFight(tx:Transaction) {
  const {move,before,after}=tx
  const pawn=before.men.find(m=>m.square===move.from)!
  const final=after.men.find(m=>m.id===pawn.id)!
  // A legal capture removes exactly one identity, including en passant.
  const victim=before.men.find(m=>!after.men.some(n=>n.id===m.id))
  if(!isPawnFight(tx) || !victim || victim.type!==move.captured)throw Error('Sai mục tiêu của Tốt')
  const enPassant=victim.square!==move.to
  const start=center(move.from), target=center(victim.square), finish=center(move.to)
  const direction=target.clone().sub(start)
  const distance=direction.length()*1000
  const yaw=Math.atan2(direction.x,direction.z)
  const initial=facing(before,pawn), last=facing(after,final)
  const home=pawn.color==='w' ? Math.PI : 0
  // The crown is off centre. Side-on it can meet a recess in the sole
  // (0.208 mm at -90°). Face the incoming pawn before the launch when
  // capturing en passant or freeing the king from a checking pawn.
  const resting=facing(before,victim)
  const defending=victim.type==='q' ? yaw+MathUtils.degToRad(contact.queenYaw)
    : enPassant || before.checkers.includes(victim.square) ? yaw+Math.PI : resting
  const {shifts}=planMotion(tx)
  const others=before.men.filter(m=>m!==pawn && m!==victim).map(man=>{
    const shift=enPassant ? undefined : shifts.get(man.id)
    const initial=facing(before,man)
    return {man,from:center(man.square),initial,final:facing(after,man),
      offset:shift?.offset??new Vector3(),angle:shift?.yaw??initial}
  })
  return {start,target,finish,pawn,victim,others,enPassant,initial,last,home,yaw,
    resting,defending,distance,direction:direction.normalize(),
    duration:(enPassant ? pawnSlide.to+9 : clip.end)/clip.fps}
}

// Retain the approved vertical path and bevel roll in millimetres. Only
// shorten the horizontal flight when the captured pawn is one file away.
export function pawnPath(plan:ReturnType<typeof planPawnFight>,strike:ReturnType<typeof attack>) {
  const {start,target,finish,enPassant,direction,distance,initial,yaw,last,home}=plan
  return (frame:number)=>{
    const {position,rotation}=strike.pose(Math.min(frame,clip.end))
    const face=smoothstep(frame,0,8), recover=smoothstep(frame,60,73)
    const localYaw=Math.PI+Math.PI/4*(face-recover)
    const aligned=turn(initial,yaw,face)
    let angle=turn(aligned,enPassant?home:last,recover)
    if(enPassant)angle=turn(angle,last,smoothstep(frame,pawnSlide.to+1,pawnSlide.to+9))
    rotation.premultiply(new Quaternion().setFromAxisAngle(up,angle-localYaw))
    const y=position.y
    if(frame>=clip.apex+1){
      position.copy(target)
      if(enPassant)position.lerp(finish,travel(frame,pawnSlide))
    } else {
      const along=position.sub(origin).dot(forward)+(distance-reach)*smoothstep(frame,clip.launch,clip.apex+1)
      position.copy(start).addScaledVector(direction,along*.001)
    }
    position.y=y*.001
    return {position,rotation}
  }
}
