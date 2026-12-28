import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {clip} from '../pawn/attack.ts'
import {rate} from '../game/stoneMix.ts'
import {hash} from './glb.mjs'

const source=new URL('../../artifacts/m33b/r1/source/',import.meta.url)
const takes={
  'rush.wav':'924453dfeb96b74b80990c41b61cc1a273af94293ea31d3c574c0a880c1b5049',
  'crush.wav':'4d4013b9dd05cfd38596697b27212bbaa6cfbfecddd863f1804fbfc18c862ced',
  'slam.wav':'874860aa874f6d6daa96e3ec3d6c1dbba218916822290bfff88b4aa6c5e3114a'
}
async function pcm(file,sha,channels=2) {
  const bytes=await readFile(file)
  assert.equal(hash(bytes),sha,String(file))
  return new Float32Array(Uint8Array.from(execFileSync('ffmpeg',[
    '-v','error','-i','pipe:0','-ar',String(rate),'-ac',String(channels),'-f','f32le','pipe:1'
  ],{input:bytes})).buffer)
}

export async function stoneSounds(queen) {
  const move=await pcm(join(homedir(),'Downloads','Queen_Move.wav'),queen,1)
  assert.equal(move.length,75600)
  const [rush,crush,slam]=await Promise.all(Object.entries(takes).map(([file,sha])=>pcm(new URL(file,source),sha)))
  const frame=f=>Math.round(f*rate/clip.fps)
  const mix=new Float32Array(frame(clip.end)*2)
  // Sample anchors are the leading edges of the original transients. Trim
  // generated pre-roll and keep the stereo image and phase across each cut.
  function layer(sound,f,anchor,before,after,gain,speed=1,fade=12){
    const a=Math.round(before*48),b=Math.round(after*48)
    for(let i=-a;i<b;i++){
      const p=anchor+i*speed, k=Math.floor(p)
      const w=gain*Math.min(1,(i+a)/Math.min(a,320),(b-i)/(48*fade))
      for(let c=0;c<2;c++){
        const j=2*k+c
        mix[2*(frame(f)+i)+c]+=w*(sound[j]+(sound[j+2]-sound[j])*(p-k))
      }
    }
  }
  layer(rush,clip.launch,15841,85,510,.78,1,60)
  // Compress the passing air on the descent and cut it beneath the crack.
  layer(rush,clip.impact,23100,182,12,.65,.87,44)
  layer(crush,clip.impact,7892,4,124,.87,1,62)
  layer(slam,clip.impact,6567,3,143,.34,1.32,55)
  // Bring the next two breaks onto the release of the middle and lower hulls.
  layer(crush,clip.impact+.75,11520,4,96,.34,1.16,35)
  layer(crush,clip.impact+1.5,15060,6,108,.39,1.1,41)
  layer(slam,clip.land,6567,3,800,1.23,.94,70)
  layer(crush,clip.land,7892,3,100,.42,.76,60)
  // Secondary stone chatter is quieter than the planted base.
  layer(crush,clip.land+1,28790,12,700,.30,1.03,90)
  // Snap each composite transient to its own marker. Only shift the local
  // burst, crossfading in the quiet margins. Keep the two peaks 8000 samples apart.
  for(const f of [clip.impact,clip.land]){
    const i=frame(f)
    let offset=0,peak=0
    for(let j=0;j<480;j++)for(let c=0;c<2;c++){
      const value=Math.abs(mix[2*(i+j)+c])
      if(value>peak){peak=value;offset=j}
    }
    for(let j=-720;j<6000;j++){
      const w=Math.min(1,(j+720)/96,(6000-j)/720)
      for(let c=0;c<2;c++){
        const k=2*(i+j)+c
        mix[k]+=w*(mix[k+offset*2]-mix[k])
      }
    }
  }
  const peak=mix.reduce((max,x)=>Math.max(max,Math.abs(x)),0)
  assert.ok(peak>.45 && peak<1.6)
  for(let i=0;i<mix.length;i++)mix[i]*=.89/peak
  return {move,attack:mix,sources:{'Queen_Move.wav':queen,...takes}}
}
