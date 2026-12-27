import { test } from 'node:test'
import assert from 'node:assert/strict'
import { duelAudio } from '../game/duelAudio.ts'

const timing={rate:48000,impactStart:179773,impactPeak:3959}
const onset=timing.impactStart/timing.rate
const peak=onset+timing.impactPeak/timing.rate
const settings={speed:1,cinematic:true,volume:.8,muted:false}

// Advance Web Audio and the capped visual clock independently.
let device
globalThis.window=globalThis
globalThis.AudioContext=class {
  constructor(){device=this}
  currentTime=1
  state='running'
  sources=[]
  createGain(){return {gain:{},connect(){}}}
  createBuffer(channels,n,rate){return {duration:n/rate,getChannelData:()=>new Float32Array(n)}}
  createBufferSource(){
    const source={playbackRate:{value:1},connect(){},disconnect(){},
      start(when,offset){Object.assign(this,{when,offset})},stop(){this.stopped=true}}
    this.sources.push(source)
    return source
  }
  async close(){this.state='closed'}
}
function setup(speed=1){
  const audio=duelAudio(new Float32Array(timing.rate*2*9),timing)
  const options={...settings,speed}
  audio.unlock()
  let time=peak-.17
  function tick(delta,elapsed=delta){
    device.currentTime+=elapsed
    time+=audio.step(delta,options)*options.speed
    audio.sync(time,options)
    return time
  }
  return {audio,options,tick}
}

test('FX-02 · Late render cannot rewind or duplicate the impact',()=>{
  for(const speed of [.5,1,2]){
    const {audio,tick}=setup(speed)
    tick(0)
    // 350 ms render stall, visual delta capped at 120 ms.
    tick(.12,.35)
    for(let i=0;i<20;i++)tick(.025)
    assert.equal(device.sources.length,1)
    assert.ok(!device.sources[0].stopped)
    for(let i=0;i<90;i++)tick(.025)
    assert.ok(device.sources.slice(1).every(s=>s.offset>=peak+1.1))
    audio.dispose()
  }
})

test('FX-02 · Suspension and a frozen running clock keep the scheduled attack',()=>{
  for(const state of ['suspended','interrupted','running']){
    const {audio,tick}=setup()
    tick(0)
    device.state=state
    for(let i=0;i<55;i++)assert.ok(tick(.01,0)<onset)
    device.state='running'
    for(let i=0;i<40;i++)tick(.01)
    assert.equal(device.sources.length,1)
    assert.ok(device.sources[0].offset<onset && !device.sources[0].stopped)
    audio.dispose()
  }
})

test('FX-03 · Silent devices cannot block a move or release a stale hit',()=>{
  const {audio,tick}=setup()
  device.currentTime=0
  tick(0)
  for(let i=0;i<24;i++)tick(.05,0)
  assert.equal(device.sources.length,0)
  assert.ok(tick(.05)>peak)
  assert.equal(device.sources.length,0)
  audio.sync(7,settings)
  assert.equal(device.sources[0].offset,7)
  audio.reset()
  assert.ok(device.sources[0].stopped)
  audio.sync(peak,settings)
  assert.equal(device.sources[1].offset,onset)
  audio.dispose()
  const missing=duelAudio(null,timing)
  assert.equal(missing.available,false)
  assert.equal(missing.step(.1,settings),.1)
})

test('UX-05 · Speed and pause preserve the audio cursor, mute skips intentionally',()=>{
  const {audio,tick,options}=setup()
  tick(0)
  tick(.12)
  options.speed=2
  tick(.02)
  assert.equal(device.sources[0].playbackRate.value,2)
  tick(.025)
  audio.stop()
  assert.ok(device.sources[0].stopped)
  tick(0,1)
  assert.ok(Math.abs(device.sources[1].offset-(peak+.02))<1e-9)
  options.muted=true
  tick(.1)
  assert.ok(device.sources[1].stopped)
  options.muted=false
  const now=tick(0)
  assert.ok(Math.abs(device.sources[2].offset-now)<1e-9)
  audio.reset()
  assert.ok(device.sources[2].stopped)
  audio.dispose()
})
