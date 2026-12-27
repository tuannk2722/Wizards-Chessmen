import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {hash} from './glb.mjs'

const rate=48000
const frame=f=>Math.round(f*rate/30)

async function source(name,sha,channels){
  const wav=await readFile(join(homedir(),'Downloads',name))
  assert.equal(hash(wav),sha,name+' changed, recheck the timing before mixing')
  const pcm=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-ar',String(rate),
    '-ac',String(channels),'-f','f32le','pipe:1'],{input:wav})
  return new Float32Array(Uint8Array.from(pcm).buffer)
}

// The move recording has a friction crest and a distinct stop, followed by a quiet tail.
// Keep the original pitch. Use the same sample landmarks to time both root trajectories.
export function slideTiming(reach){
  const brake=46787, stop=62813
  const diagonal=Math.hypot(60,60)
  const delay=Math.ceil(stop/1600)-19
  function slide(from,offset,mm,gain){
    return {from,offset,mm,gain,brake:from+(brake-offset)/1600,to:from+(stop-offset)/1600}
  }
  return {delay,slides:[
    slide(0,0,3*diagonal-reach,.94),
    slide(189+delay,stop-frame(26),reach,.64)
  ]}
}

export async function soundtrack(marker,end,slides){
  const sources={
    'Queen_Move.wav':'963c285633312a5965cc783af01482b183dec53690b76e946a0b30fb3f6fe3ee',
    'Queen_Impact.wav':'7a1fc0fc284c974eac80b14a6a3e98914e5dfcaf61aa36e7bf203de1c70f50f6'
  }
  const move=await source('Queen_Move.wav',sources['Queen_Move.wav'],1)
  const impact=await source('Queen_Impact.wav',sources['Queen_Impact.wav'],2)
  const mix=new Float32Array(frame(end)*2)
  for(const {from,offset,gain} of slides){
    const start=frame(from)
    for(let i=0;i<move.length-offset;i++){
      const fade=offset ? Math.min(1,i/frame(3)) : 1
      const value=move[offset+i]*gain*fade
      mix[2*(start+i)]=mix[2*(start+i)+1]=value
    }
  }
  // Retain the stereo decay and all subsequent fragment transients.
  const impactPeak=3959
  const impactStart=frame(marker)-impactPeak
  for(let i=0;i<impact.length;i++)mix[impactStart*2+i]+=impact[i]*.92
  assert.ok(mix.every(x=>Math.abs(x)<1),'Audio clipping')
  const pcm=Buffer.from(mix.buffer)
  const info={rate,channels:2,sources,slides,impactStart,impactPeak,sha256:hash(pcm)}
  return {pcm,info}
}
