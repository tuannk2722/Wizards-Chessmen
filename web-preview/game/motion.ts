import { Vector3 } from 'three'
import { cell } from './dimensions.ts'
import { center } from './marks.ts'
import type { Man, Position, Transaction } from './match.ts'

const forward = (man:Man) => man.color === 'w' ? Math.PI : 0

// Yaw is absolute in world space. Recompute from the full position, including
// discovered and double checks, promotions and moves by the opposing king.
export function facing(position:Position, man:Man) {
  if (man.square[1] === (man.color==='w'?'8':'1') || position.checkers.includes(man.square)) {
    const king = position.men.find(p=>p.color!==man.color && p.type==='k')!
    const d = center(king.square).sub(center(man.square))
    return Math.atan2(d.x,d.z)
  }
  return forward(man)
}

// Outward-rounded bounds in mm of the centred, forward-facing F0 meshes,
// including chairs, weapons and the scaled knight. Checked against vertices in Chrome.
// x,z limit movement towards neighbours. d bounds |x|+|z| for diagonal sweeps.
export const bounds = {
  p:{x:17, z:11.8, d:22.2}, r:{x:25.7, z:21.9, d:42.2},
  b:{x:27.2, z:20.4, d:38.6}, q:{x:20.2, z:24.4, d:42.5},
  k:{x:23.4, z:24.7, d:45.3}, n:{x:16.6, z:33.5, d:42.7},
}
const pitch=1000*cell
type Shift = { offset:Vector3, yaw:number }
type Route = 'slide'|'diagonal'|'long-first'|'short-first'|'jump'|'castle'

function clearCorners(mover:Man, others:Man[], start:Vector3, delta:Vector3, shifts:Map<string,Shift>) {
  const dx=Math.sign(delta.x), dz=Math.sign(delta.z)
  const steps=Math.round(Math.abs(delta.x)/cell)
  for (const man of others) {
    const relative=center(man.square).sub(start)
    const x=Math.round(relative.x/cell)*dx, z=Math.round(relative.z/cell)*dz
    // At each crossed vertex only the two flank squares can touch the sweep.
    if (Math.abs(x-z)!==1 || Math.min(x,z)<0 || Math.max(x,z)>steps) continue
    const b=bounds[man.type]
    // Separate the two projections on the diagonal normal. Even small pieces
    // make a visible gesture. Keep the entire blocker inside its own square.
    const total=Math.max(7,b.d+bounds[mover.type].d+1-pitch)
    const roomX=pitch/2-b.x-.15, roomZ=pitch/2-b.z-.15
    const sx=Math.min(roomX,Math.max(total/2,total-roomZ))
    const sign=x-z
    const offset=new Vector3(sign*dx*sx,0,-sign*dz*(total-sx)).multiplyScalar(.001)
    shifts.set(man.id,{offset,yaw:forward(man)})
  }
}

function castleLanes(king:Man, rook:Man, rookEnd:Man, others:Man[], shifts:Map<string,Shift>) {
  // Split the back rank into two parallel lanes. Open only the files swept by
  // the rook. Propagate just the missing clearance towards the centre.
  const inward=king.color==='w'?-1:1
  function shift(man:Man, mm:number, yaw=forward(man)) {
    shifts.set(man.id,{offset:new Vector3(0,0,inward*mm*.001),yaw})
  }
  const back=bounds.k.z+1-pitch/2
  const front=back+bounds.k.z+bounds.r.z+1
  shift(king,back)
  shift(rook,front)
  for (const file of 'abcdefgh') {
    if ((file<rook.square[0] && file<rookEnd.square[0]) ||
        (file>rook.square[0] && file>rookEnd.square[0])) continue
    let edge=front+bounds.r.z
    for (let i=1;i<8;i++) {
      const square=file+(Number(king.square[1])-inward*i)
      const p=others.find(m=>m.square===square)
      if (!p) break
      const b=bounds[p.type]
      if (edge+1+b.z<=i*pitch) break
      // Turn a long lance sideways to limit displacement of the next rank.
      const turn=p.type==='n' && edge+1+b.z-i*pitch>20
      const extent=turn?b.x:b.z
      const distance=Math.max(0,edge+1+extent-i*pitch)
      shift(p,distance,forward(p)+(turn?Math.PI/2:0))
      edge=i*pitch+distance+extent
    }
  }
}

function knightRoute(start:Vector3, end:Vector3, others:Man[]) {
  const dx=end.x-start.x, dz=end.z-start.z
  const longX=Math.abs(dx)>Math.abs(dz)
  const occupied=others.map(m=>center(m.square))
  for (const route of ['long-first','short-first'] as const) {
    const xFirst=longX===(route==='long-first')
    const elbow=new Vector3(xFirst?end.x:start.x,0,xFirst?start.z:end.z)
    // Three unit steps, so only the centres at steps one and two can block.
    const middle=(route==='long-first'?start:end).clone().lerp(elbow,.5)
    if (!occupied.some(p=>p.distanceToSquared(elbow)<1e-10 || p.distanceToSquared(middle)<1e-10))
      return {route,elbow}
  }
  return {route:'jump' as const,elbow:null}
}

const ease=(n:number)=>{
  const t=Math.max(0,Math.min(1,n))
  return t*t*(3-2*t)
}
const angle=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))

export function planMotion({before,after,move}:Transaction) {
  const mover=before.men.find(m=>m.square===move.from)!
  const start=center(move.from), end=center(move.to), delta=end.clone().sub(start)
  const final=new Map(after.men.map(m=>[m.id,m]))
  const others=before.men.filter(m=>m!==mover && final.has(m.id))
  const rook=others.find(m=>m.square!==final.get(m.id)!.square)
  const shifts=new Map<string,Shift>()
  let route:Route='slide', elbow:Vector3|null=null
  if (rook) {
    route='castle'
    castleLanes(mover,rook,final.get(rook.id)!,others,shifts)
  } else if (mover.type==='n') {
    const path=knightRoute(start,end,others)
    route=path.route
    elbow=path.elbow
  } else if (delta.x && delta.z) {
    route='diagonal'
    clearCorners(mover,others,start,delta,shifts)
  }

  const tracks=before.men.map(man=>{
    const next=final.get(man.id)
    const shift=shifts.get(man.id)
    const from=center(man.square), to=next?center(next.square):from
    const initial=facing(before,man), target=next?facing(after,next):initial
    const transit=shift?.yaw ?? (man===mover && route==='diagonal' ? forward(man) : initial)
    return {man,from,to,visible:!!next,shift,initial,turnIn:angle(initial,transit),turnOut:angle(transit,target)}
  })
  const prepare=tracks.some(p=>Math.abs(p.turnIn)>.001) ? .13 : 0
  const settle=tracks.some(p=>Math.abs(p.turnOut)>.001) ? .14 : 0
  const open=shifts.size ? .105 : 0
  const travel=route==='jump' ? .72 : elbow ? .42 : route==='castle' ? .32 : .19+.036*delta.length()/cell
  const duration=prepare+2*open+travel+settle

  // All transforms are sampled from absolute time, including pauses and skips.
  function sample(seconds:number) {
    const slide=seconds-prepare-open
    const t=Math.max(0,Math.min(1,slide/travel))
    const out=open ? ease(Math.min(seconds-prepare, duration-settle-seconds)/open) : 0
    const enter=prepare?ease(seconds/prepare):1
    const leave=settle?ease((seconds-duration+settle)/settle):1
    return tracks.map(({man,from,to,visible,shift,initial,turnIn,turnOut})=>{
      let jump=null
      const position=from.clone()
      if (man===mover && elbow) {
        const bend=route==='long-first'?2/3:1/3
        if(t<=bend) position.lerp(elbow,ease(t/bend))
        else position.copy(elbow).lerp(to,ease((t-bend)/(1-bend)))
      } else if (man===mover && route==='jump') {
        // The highest F0 is 96.986 mm. Clear it before moving horizontally,
        // then arc over the obstruction and land vertically inside the target.
        const flight=ease((t-.26)/.48)
        position.lerp(to,flight)
        position.y=.103*ease(Math.min(t,1-t)/.26)+(flight===1 ? 0 : .018*Math.sin(Math.PI*flight))
        // K03 takes off at F24 and lands at F39. Blend at the two ends,
        // keeping the widest lance poses above the other pieces.
        jump={frame:24+(t-.26)*15/.48,weight:ease(Math.min((t-.06)/.21,(.83-t)/.14))}
      } else position.lerp(to,ease(t))
      if (shift) position.addScaledVector(shift.offset,out)
      const yaw=initial+turnIn*enter+turnOut*leave
      return {man,position,yaw,visible,jump}
    })
  }
  const flight=route==='jump' ? {
    endpoints:[start,end],
    weight:(seconds:number)=>ease(Math.min(seconds,travel-seconds)/(.22*travel)),
  } : null
  return {route,duration,sample,shifts,flight}
}
