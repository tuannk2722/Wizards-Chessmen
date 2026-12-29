import { MathUtils } from 'three'
import type { Transaction } from './match.ts'
import { pairing } from './pairs.ts'
import { center } from './marks.ts'
import { facing, planMotion } from './motion.ts'

export const encounter='1q4k1/8/8/3pN3/3PP3/8/8/6K1 b - - 0 1'

export function isDuel(tx:Transaction){
  return pairing(tx)?.attack==='throne'
}

type Slide={from:number,brake:number,to:number}
export function travel(frame:number,{from,brake,to}:Slide){
  const t=MathUtils.clamp(frame,from,to)-from
  const up=7, down=to-brake, duration=to-from
  const area=duration-(up+down)/2
  if(t<up)return t*t/(2*up*area)
  if(t<brake-from)return (t-up/2)/area
  return 1-(duration-t)**2/(2*down*area)
}
export const turn=(a:number,b:number,t:number)=>a+t*Math.atan2(Math.sin(b-a),Math.cos(b-a))

// Contacts are measured relative to the blow, while the incoming heading
// comes from the board (including previous checks and back-rank turns).
export function closestContact<T extends {knightYaw:number}>(contacts:T[],relative:number) {
  const distance=(c:T)=>Math.abs(turn(relative,MathUtils.degToRad(c.knightYaw),1)-relative)
  return contacts.reduce((best,c)=>distance(c)<distance(best) ? c : best)
}

type Range=ReturnType<typeof planDuel>['kind']
type Measured={attackReach:number}

// Select reach before planning the slide. Only after that can the defender's
// absolute direction be compared with headings measured in attack space.
export function planThrone<N extends Measured & {knightYaw:number}, P extends Measured & {targetYaw:number}>(
  tx:Transaction,knight:Record<Range,N[]>,pawn:Record<Range,P>){
  const pair=pairing(tx)
  if(pair?.attack!=='throne')throw Error('Sai cặp đánh bằng ngai')
  const stone=pair.target==='p'
  const plan=planDuel(tx,stone?pawn.far.attackReach:knight.far[0].attackReach)
  const selected=stone ? pawn[plan.kind] : closestContact(knight[plan.kind],plan.defending-plan.yaw)
  const heading='targetYaw' in selected ? selected.targetYaw : selected.knightYaw
  return {plan,selected,heading,stone}
}

// Positions in metres. The clip, its swept volume and Rapier share one
// attack-local frame in millimetres, with +Z pointing at the destination.
export function planDuel(tx:Transaction,reach:number) {
  const {before,after,move}=tx
  const queen=before.men.find(m=>m.square===move.from)!
  const victim=before.men.find(m=>m.square===move.to)!
  const start=center(move.from), target=center(move.to)
  const files=Math.abs(move.from.charCodeAt(0)-move.to.charCodeAt(0))
  const ranks=Math.abs(Number(move.from[1])-Number(move.to[1]))
  const kind:'far'|'diagonal'|'straight'=Math.max(files,ranks)>1 ? 'far' : files && ranks ? 'diagonal' : 'straight'
  const direction=target.clone().sub(start).normalize()
  const attacker=kind==='far' ? target.clone().addScaledVector(direction,-reach/1000) : start.clone()
  const yaw=Math.atan2(direction.x,direction.z)
  const {shifts}=planMotion(tx)
  const others=before.men.filter(m=>m!==queen && m!==victim).map(man=>{
    const shift=shifts.get(man.id)
    const initial=facing(before,man), final=facing(after,man)
    const from=center(man.square)
    return {man,from,initial,final,shift}
  })
  return {kind,start,target,attacker,yaw,others,queen,victim,advance:start.distanceTo(attacker)*1000,
    initial:facing(before,queen), final:facing(after,after.men.find(m=>m.id===queen.id)!),
    defending:facing(before,victim)}
}
