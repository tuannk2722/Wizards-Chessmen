import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {stoneAudio} from '../game/stoneAudio.ts'
import {stoneMix,rate} from '../game/stoneMix.ts'
import {pawnSlide} from '../game/pawnPath.ts'
import {clip} from '../pawn/attack.ts'
import {stoneSounds} from '../scripts/m33b-sound.mjs'

const {audio}=JSON.parse(readFileSync(new URL('../../artifacts/m2/r3/demo/manifest.json',import.meta.url)))
const sounds=await stoneSounds(audio.sources['Queen_Move.wav'])
const sample=t=>Math.round(t*rate)
const frame=f=>sample(f/clip.fps)
function peak(pcm,from=0,to=pcm.length/2){
  let value=0,index=from
  for(let i=from*2;i<to*2;i++)if(Math.abs(pcm[i])>value){
    value=Math.abs(pcm[i])
    index=Math.floor(i/2)
  }
  return {index,value}
}
const valid=pcm=>assert.ok(pcm.every(x=>Math.abs(x)<1) && peak(pcm).value>.1)

test('FX-02 · Ma sát, hãm và dừng tại đích ở cao độ gốc',()=>{
  for(const [route,travel] of [['slide',.226],['slide',.262],['diagonal',.5464],['castle',.32],
      ['short-first',.42],['long-first',.42],['jump',.72]]){
    const depart=.235, end=depart+travel
    const data=stoneMix(sounds,{route,depart,travel,duration:end+.105})
    valid(data)
    assert.equal(peak(data,0,sample(depart)).value,0)
    assert.equal(peak(data,sample(end)-200).index,sample(end))
    if(route==='jump')assert.equal(peak(data,sample(depart+.06),sample(end-.02)).value,0)
    else if(!route.includes('first'))assert.equal(peak(data).index,sample(depart+.56*travel))
    assert.equal(peak(data,sample(end+.12)).value,0)
  }
})

const fight={duration:clip.end/clip.fps,slide:null}
test('FX-01–02 · Cú bật, nứt và dầm xuống bàn, trượt riêng sau bắt qua đường',()=>{
  const pcm=stoneMix(sounds,fight)
  valid(pcm)
  assert.equal(peak(pcm,0,frame(20)).value,0)
  assert.ok(peak(pcm,frame(23),frame(28)).value>.1)
  assert.equal(peak(pcm,frame(38),frame(48)).index,frame(44))
  assert.equal(peak(pcm).index,frame(49))
  assert.equal(peak(pcm,frame(75)).value,0)
  const ep=stoneMix(sounds,{slide:pawnSlide,duration:105/30})
  valid(ep)
  assert.deepEqual(pcm,ep.slice(0,pcm.length))
  assert.equal(peak(ep,frame(84)).index,frame(91))
  assert.equal(peak(ep,frame(96)-200).index,frame(96))
  assert.equal(stoneMix({move:null,attack:null},fight),null)
})

let device
globalThis.window=globalThis
globalThis.AudioBuffer=class{
  constructor({length,sampleRate}){this.duration=length/sampleRate;this.length=length}
  getChannelData(){return new Float32Array(this.length)}
}
globalThis.AudioContext=class{
  constructor(){device=this}
  currentTime=1
  state='running'
  nodes=[]
  createGain(){return {gain:{},connect(){}}}
  createBufferSource(){
    const node={playbackRate:{value:1},connect(){},disconnect(){},
      start(when,offset){Object.assign(this,{when,offset})},stop(){this.stopped=true}}
    this.nodes.push(node)
    return node
  }
  async close(){this.state='closed'}
}
const options={speed:1,volume:.8,muted:false,cinematic:true}
test('FX-03 · Bật âm lần đầu sau va chạm không phát lại phần đã tắt',()=>{
  const player=stoneAudio(sounds)
  player.prepare(fight)
  player.advance(1.8,.1,{...options,muted:true})
  player.unlock()
  player.advance(1.9,.02,options)
  assert.ok(device.nodes[0].offset>=1.9)
  player.dispose()
})
test('FX-03 · Chỉ một nguồn khi đổi tốc độ, ẩn tab, tắt âm, hủy và phát lại',()=>{
  const player=stoneAudio(sounds)
  player.prepare(fight)
  player.unlock()
  let time=0
  function tick(delta,extra={}){
    device.currentTime+=delta
    time=player.advance(time,Math.min(delta,.12),{...options,...extra})
  }
  tick(0)
  for(let i=0;i<14;i++)tick(.1)
  tick(.05,{speed:2})
  tick(.15,{speed:2})
  assert.equal(device.nodes.length,1)
  assert.equal(device.nodes[0].playbackRate.value,2)
  player.pause(true)
  const paused=time
  tick(1)
  assert.equal(time,paused)
  assert.equal(device.nodes.length,1)
  assert.ok(device.nodes[0].stopped)
  player.pause(false)
  tick(0)
  assert.ok(Math.abs(device.nodes[1].offset-1.75)<1e-7)
  tick(.1,{muted:true})
  tick(.1,{volume:0})
  tick(.01)
  assert.ok(device.nodes[2].offset>=1.75)
  player.reset()
  assert.ok(device.nodes.every(n=>n.stopped))
  player.prepare(fight)
  time=0
  tick(0)
  assert.equal(device.nodes.at(-1).offset,0)
  player.dispose()
})
test('FX-03 · Thiết bị dừng không giữ ván quá một giây hoặc phát bù cú cũ',()=>{
  for(const state of ['running','suspended']){
    const player=stoneAudio(sounds)
    player.unlock()
    player.prepare(fight)
    device.state=state
    let time=0
    for(let i=0;i<34;i++)time=player.advance(time,.1,options)
    assert.ok(time>2)
    device.currentTime+=1
    device.state='running'
    player.advance(time,.1,options)
    assert.ok(device.nodes.every(n=>n.stopped))
    player.dispose()
  }
})
