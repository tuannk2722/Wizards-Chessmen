import { MathUtils, Quaternion, Vector3 } from 'three'
import { cell } from '../game/dimensions.ts'

// Local stage in mm, +Z faces the viewer. Rotate the whole study by π for Crimson.
export const clip = {
  name:'PAWN_ATK_01', fps:30, launch:23, apex:38, impact:44, land:49, end:84,
}
const half = cell*500
export const origin = new Vector3(half,0,half)
export const target = new Vector3(-half,0,-half)
const forward = target.clone().sub(origin).normalize()
const y = new Vector3(0,1,0), x = new Vector3(1,0,0)
const ease = MathUtils.smoothstep


// The rear contact travels around the bevel. Integrate the support height
// over the tilt to roll the rounded edge without sliding it on the board.
export function attack(sole:Vector3[], height:number) {
  if (!(height>0 && Number.isFinite(height)) || !sole.length) throw Error('Sai điểm tựa')
  const {launch,apex,impact,land} = clip
  const peak = height+46
  function support(angle:number) {
    const s=Math.sin(angle), c=Math.cos(angle)
    let lift=-Infinity
    for (const p of sole) lift=Math.max(lift,-p.z*s-p.y*c)
    return lift
  }
  function roll(angle:number) {
    let distance=0
    for(let i=0;i<12;i++) distance+=support(angle*(i+.5)/12)
    return -distance*angle/12
  }
  const push=MathUtils.degToRad(13)
  const start=support(push), back=roll(push)
  function pose(f:number) {
    const yaw=Math.PI+Math.PI/4*(ease(f,0,8)-ease(f,60,73))
    const tilt=MathUtils.degToRad(25*ease(f,7,18)-12*ease(f,20,launch)-13*ease(f,launch,apex))
    let position:Vector3
    if(f<launch) {
      position=origin.clone().addScaledVector(forward,roll(tilt))
      position.y=support(tilt)
    } else {
      position=origin.clone().addScaledVector(forward,back).lerp(target,ease(f,launch,apex+1))
      if(f<=apex) position.y=peak-(peak-start)*((apex-f)/(apex-launch))**2
      else if(f<=impact) {
        // A slow turn at the apex, then drive the base straight into the crown.
        const t=(f-apex)/(impact-apex)
        position.y=peak-(peak-height)*t*t*(.45+.55*t)
      } else if(f<land) {
        // The fracture absorbs part of the impulse. Keep moving until the hard stop.
        const t=(f-impact)/(land-impact)
        position.y=height*(1-t)*(1+.18*t)
      } else position.y=0
    }
    const rotation=new Quaternion().setFromAxisAngle(y,yaw)
      .multiply(new Quaternion().setFromAxisAngle(x,-tilt))
    return {position,rotation}
  }
  return {pose,peak}
}
