export type Playback={ speed:number, cinematic:boolean, volume:number, muted:boolean }
type Timing={rate:number,impactStart:number,impactPeak:number}

// Times are in seconds of the mixed PCM, independent of the current playback rate.
export function duelAudio(samples:Float32Array|null,{rate,impactStart,impactPeak}:Timing) {
  let context:AudioContext|undefined, buffer:AudioBuffer|undefined
  let source:AudioBufferSourceNode|undefined, gain:GainNode
  const onset=impactStart/rate
  // The original impact has decayed to silence by peak + 1.1 s. Correct any
  // residual drift in the quiet gap before the second slide.
  const tail=(impactStart+impactPeak)/rate+1.1
  let start=0, heard=onset
  let lastClock=-1, lastTime=-1, stagnant=0, held=0
  function consume(time:number){
    heard=Math.max(heard,Math.min(time,tail))
  }
  function stop(){
    if(!source || !context)return
    consume((context.currentTime-start)*source.playbackRate.value)
    source.stop()
    source.disconnect()
    source=undefined
  }
  function reset(){
    stop()
    heard=onset
    lastClock=lastTime=-1
    stagnant=held=0
  }
  function unlock(){
    if(!samples || !window.AudioContext)return
    try {
      if(!context){
        context=new AudioContext()
        gain=context.createGain()
        gain.connect(context.destination)
        buffer=context.createBuffer(2,samples.length/2,rate)
        for(let i=0;i<2;i++){
          const channel=buffer.getChannelData(i)
          for(let j=0;j<channel.length;j++)channel[j]=samples[j*2+i]
        }
      }
      if(context.state!=='running')void context.resume().catch(()=>{})
    }catch{stop()}
  }
  // A device can report running while its sample clock is frozen. Allow for
  // quantized clock reads, then hold only this cue for at most one second per move.
  function step(delta:number,{muted,volume}:Playback){
    if(!context || !buffer || muted || !volume || heard>=tail ||
      lastTime<onset-.4 || lastTime>=tail)return delta
    if(context.state==='running' && context.currentTime!==lastClock){
      stagnant=0
      return delta
    }
    stagnant+=delta
    if(context.state==='running' && stagnant<.045)return delta
    if(held+delta<=1){
      held+=delta
      return 0
    }
    // No working output device. Don't block the game or queue a stale hit.
    stop()
    heard=tail
    return delta
  }
  function sync(time:number,{speed,volume,muted}:Playback) {
    if(muted || !volume){
      stop()
      consume(time)
      return
    }
    if(time<-.05 || !context || !buffer || time>=buffer.duration)return stop()
    try{
      gain.gain.value=volume
      const now=context.currentTime
      const frozen=lastClock===now
      const align=lastTime<onset-.3 && time>=onset-.3 && time<onset-.1
      lastClock=now
      lastTime=time
      if(context.state!=='running' || now===0)return
      if(source){
        const rate=source.playbackRate.value
        const cursor=(now-start)*rate
        // Neither a late render nor a late device can seek across the hit.
        // Adjust speed on the playing node without losing its current sample.
        if(Math.max(cursor,time)>=onset && Math.min(cursor,time)<tail){
          if(speed!==rate){
            source.playbackRate.value=speed
            start=now-cursor/speed
          }
          return
        }
        // One tighter check in silence after the far approach, before the
        // attack. No seek once either clock enters the transient.
        if(rate===speed && (frozen || Math.abs(cursor-time)<(align?.02:.065)*speed))return
        stop()
      }
      // A pause keeps the actual sample cursor. Muting deliberately skips it.
      if(time<tail && heard>=tail)return
      const offset=time<tail && (time>=onset || heard>onset) ? heard : time
      const node=context.createBufferSource()
      node.buffer=buffer
      node.connect(gain)
      node.playbackRate.value=speed
      start=now-offset/speed
      node.start(Math.max(now,start),Math.max(0,offset))
      source=node
    }catch{stop()}
  }
  return {unlock,stop,reset,step,sync,available:!!samples && !!window.AudioContext,
    dispose(){reset();void context?.close().catch(()=>{})}}
}
