import type { planMotion } from './motion.ts'
import { clip } from '../pawn/attack.ts'

export const rate=48000
const at=(seconds:number)=>Math.round(seconds*rate)
type Motion=Pick<ReturnType<typeof planMotion>,'depart'|'travel'|'duration'|'route'>
type Slide={from:number,brake:number,to:number}
type Cue={duration:number,slide:Slide|null}
export type StoneSound={move:Float32Array|null,attack:Float32Array|null}

// Cut at the original pitch. Crossfade uncorrelated patches of the same friction
// recording. The final two anchors are measured transients in Queen_Move.wav.
export function moveMix(move:Float32Array,plan:Motion|Cue) {
  const out=new Float32Array(2*at(plan.duration+.125))
  function patch(start:number,end:number,source:number,level:number,fadeIn:number,fadeOut:number){
    const n=end-start
    for(let i=0;i<n;i++){
      const w=Math.min(1,i/fadeIn,(n-1-i)/fadeOut)
      const v=level*Math.sin(w*Math.PI/2)*move[source+i]
      out[2*(start+i)]+=v
      out[2*(start+i)+1]+=v
    }
  }
  function slide(from:number,to:number,brake:number,level=1,stop=true){
    const a=at(from),b=at(brake),c=at(to)
    const span=c-a,edge=Math.min(720,Math.floor(span*.08))
    const start=a+Math.floor(span*.21)
    const slow=b+Math.round((c-b)*.53)
    // Catch, accelerate, crest, then shed the bright scrape before the stop.
    patch(a,start+edge,11200,1.23*level,260,2*edge)
    patch(start-edge,slow+edge,46787-(b-start+edge),.54*level,2*edge,2*edge)
    patch(slow-edge,c+at(stop ? .118 : .023),62813-(c-slow+edge),level*(stop ? .9 : .41),2*edge,stop?2600:960)
  }
  if('slide' in plan){
    const s=plan.slide
    if(s)slide(s.from/clip.fps,s.to/clip.fps,s.brake/clip.fps)
  }else{
    const {depart,travel,route}=plan
    const t=(fraction:number)=>depart+travel*fraction
    if(route==='jump'){
      // No dragging through the air. Only a short push and a planted foot.
      patch(at(depart),at(depart+.055),43200,.48,180,650)
      patch(at(t(1))-480,at(t(1))+5520,62813-480,1.12,420,2300)
    }else if(route==='long-first'||route==='short-first'){
      const corner=route==='long-first'?2/3:1/3
      slide(depart,t(corner),t(corner*.56),.78,false)
      slide(t(corner),t(1),t(corner+(1-corner)*.56))
    }else slide(depart,t(1),t(.56))
  }
  return out
}

export function stoneMix({move,attack}:StoneSound,plan:Motion|Cue){
  if(!('slide' in plan))return move && moveMix(move,plan)
  const samples=move && plan.slide ? moveMix(move,plan) : new Float32Array(at(plan.duration)*2)
  if(attack)samples.set(attack)
  return attack || (plan.slide && move) ? samples : null
}
