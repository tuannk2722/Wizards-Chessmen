import {rate,stoneMix,type StoneSound} from './stoneMix.ts'
import type {Playback} from './duelAudio.ts'

// One source per transaction. A paused move retains its actual sample cursor,
// a muted move consumes the suppressed interval, cancellation discards both.
export function stoneAudio(samples:StoneSound){
  let context:AudioContext|undefined, gain:GainNode, buffer:AudioBuffer|undefined
  let node:AudioBufferSourceNode|undefined
  let paused=false
  let cursor=0, origin=0, last=-1, held=0
  function stop(){
    if(!node || !context)return
    cursor=Math.max(cursor,(context.currentTime-origin)*node.playbackRate.value)
    node.stop()
    node.disconnect()
    node=undefined
  }
  function reset(){
    stop()
    buffer=undefined
    cursor=held=0
    last=-1
    paused=false
  }
  function pause(value:boolean){
    paused=value
    if(paused)stop()
  }
  function unlock(){
    if(!window.AudioContext)return
    try{
      if(!context){
        context=new AudioContext()
        gain=context.createGain()
        gain.connect(context.destination)
      }
      if(context.state!=='running')void context.resume().catch(()=>{})
    }catch{stop()}
  }
  function prepare(plan:Parameters<typeof stoneMix>[1]){
    reset()
    const pcm=stoneMix(samples,plan)
    if(!pcm)return
    try{
      buffer=new AudioBuffer({length:pcm.length/2,numberOfChannels:2,sampleRate:rate})
      for(let c=0;c<2;c++){
        const channel=buffer.getChannelData(c)
        for(let j=0;j<channel.length;j++)channel[j]=pcm[2*j+c]
      }
    }catch{buffer=undefined}
  }
  function advance(time:number,delta:number,{speed,volume,muted}:Playback){
    if(paused)return time
    const next=time+delta*speed
    if(!buffer)return next
    if(muted || !volume || !context){
      stop()
      cursor=Math.max(cursor,next)
      return next
    }
    const now=context.currentTime
    const frozen=now===last
    last=now
    if(context.state!=='running' || frozen){
      if(held+delta<=1){held+=delta;return time}
      reset()
      return next
    }
    try{
      gain.gain.value=volume
      if(node){
        const old=node.playbackRate.value
        if(speed!==old){
          origin=now-(now-origin)*old/speed
          node.playbackRate.value=speed
        }
      }else if(cursor<buffer.duration){
        const sound=context.createBufferSource()
        sound.buffer=buffer
        sound.connect(gain)
        sound.playbackRate.value=speed
        origin=now-cursor/speed
        sound.start(now,cursor)
        node=sound
      }
    }catch{reset()}
    // Read the running sample clock on every draw, including a speed change.
    // Bound catch-up so a stalled GPU cannot skip the entire impact interval.
    if(!node)return next
    return Math.max(time,Math.min((now-origin)*speed,time+.12))
  }
  // Let the short stop resonance decay beyond arrival. A new move, mute,
  // restart, hidden tab or skipped animation can still silence it immediately.
  function finish(){buffer=undefined}
  function dispose(){reset();void context?.close().catch(()=>{})}
  return {unlock,prepare,stop,pause,reset,advance,finish,dispose,
    available:(fight:boolean)=>!!window.AudioContext && !!(fight?samples.attack:samples.move)}
}
