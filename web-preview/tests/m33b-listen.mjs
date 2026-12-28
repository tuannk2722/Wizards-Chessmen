import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {workDir} from '../scripts/m31-lock.mjs'
import {hash} from '../scripts/glb.mjs'
import {rate,stoneMix} from '../game/stoneMix.ts'
import {pawnSlide} from '../game/pawnPath.ts'
import {clip} from '../pawn/attack.ts'

const [take,run]=process.argv.slice(2)
assert.match(run,/^qa[a-z0-9_-]+$/i)
const base=workDir(take)
const out=new URL('../../artifacts/m33b/r1/'+run+'/listen/',import.meta.url)
const qa=JSON.parse(await readFile(new URL('../result.json',out)))
assert.equal(qa.take,take)
const pack=JSON.parse((await readFile(new URL('models.js',base),'utf8')).slice('window.models='.length,-1))
const meta=JSON.parse(await readFile(new URL('manifest.json',base)))
function pcm(name){
  const bytes=Buffer.from(pack[name],'base64')
  assert.equal(hash(bytes),meta[name].sha256)
  return new Float32Array(Uint8Array.from(bytes).buffer)
}
const move=pcm('move.f32'),attack=pcm('pawn.f32')
await mkdir(out)
const rows=[]
function add(name,title,detail,buffer,marks,channels=2){
  const n=buffer.length/channels
  const bins=Array.from({length:512},()=>0)
  for(let i=0;i<buffer.length;i++){
    const k=Math.floor(i*512/buffer.length)
    bins[k]=Math.max(bins[k],Math.abs(buffer[i]))
  }
  const file=name+'.wav'
  execFileSync('ffmpeg',['-v','error','-n','-f','f32le','-ac',String(channels),'-ar',String(rate),
    '-i','pipe:0','-c:a','pcm_s24le',file],{cwd:fileURLToPath(out),input:Buffer.from(buffer.buffer)})
  const peaks=bins.map((x,i)=>x>.0003?'M'+i+' 0v'+(Math.sqrt(x)*35).toFixed(1):'').join('')
  const lines=marks.map(t=>'<path d="M'+(t*rate*512/n).toFixed(2)+' -36v72" stroke="#ffb15e"/>').join('')
  rows.push(`<article><div><h2>${title}</h2><small>${detail}</small></div>
    <div class="track"><svg viewBox="0 -36 512 72" preserveAspectRatio="none"><path d="${peaks}" />
    <path d="${peaks}" transform="scale(1 -1)"/>${lines}</svg><i></i></div>
    <audio preload="auto" controls src="${file}"></audio></article>`)
}
add('source','Hậu · nguồn gốc','1.575 ms · ma sát mạnh nhất ở 975 ms, khựng ở 1.309 ms.',move,[46787/rate,62813/rate],1)
for(const [name,title,travel,route,detail] of [
  ['one','Một ô',.226,'slide','Hãm ở 127 ms, dừng ở 226 ms.'],
  ['two','Hai ô · e4 hoặc d5',.262,'slide','Hãm ở 147 ms, dừng ở 262 ms.'],
  ['long','Chéo bảy ô',.19+.036*7*Math.SQRT2,'diagonal','Hãm ở 306 ms, dừng ở 546 ms.'],
  ['corner','Mã · trượt chữ L',.42,'long-first','Đổi hướng ở 280 ms, dừng ở 420 ms.'],
  ['jump','Mã · nhảy qua quân',.72,'jump','Bật tại chỗ, ngắt ma sát trên không, đặt chân ở 720 ms.']
]){
  const samples=stoneMix({move,attack},{route,travel,depart:0,duration:travel})
  const marks=route==='jump'?[travel]:[route==='long-first' ? .28 : travel*.56,travel]
  add(name,title,detail,samples,marks)
}
const times=[clip.launch,clip.impact,clip.land].map(f=>f/clip.fps)
add('attack','Tốt · e4 × d5','F23 bật, F44 chạm và vỡ, F49 nện xuống bàn.',attack,times)
add('pass','Tốt · bắt qua đường','Nghiền tại ô nạn nhân, trượt sang đích từ F84 đến F96.',
  stoneMix({move,attack},{duration:105/30,slide:pawnSlide}),[...times,84/30,96/30])
await writeFile(new URL('index.html',out),`<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Âm thanh quân đá · M3.3B</title>
<style>
*{box-sizing:border-box}body{color:#f0e6cd;background:radial-gradient(ellipse at 20% 0%,#1d3a32,#091815 60%);margin:auto;padding:36px 5% 60px;max-width:1280px;font:16px/1.5 "Segoe UI",sans-serif}
header,article{display:grid;align-items:center;gap:4%}header{grid-template-columns:1fr 38%;margin-bottom:30px}h1,h2{font:normal 38px/1.25 "Times New Roman",serif;margin:8px 0}h2{font-size:21px}p,small{color:#baccc1}a,b{color:#ebc184}b{font-size:12px;letter-spacing:.18em}
video{width:100%;border-radius:8px;background:#112620}article{border-top:1px solid #bda37247;padding:16px 0;grid-template-columns:29% 39% 24%}audio{width:100%;height:38px;color-scheme:dark}
audio::-webkit-media-controls-current-time-display,audio::-webkit-media-controls-time-remaining-display{display:none}
.track{position:relative}svg{display:block;height:68px;width:100%;stroke:#95d4bc;fill:none}
i{position:absolute;inset:0 auto 0 0;width:2px;background:#fff;display:none}
@media(max-width:940px){header,article{grid-template-columns:1fr;gap:8px}video{max-width:480px}article{padding:20px 0}audio{max-width:380px}}
</style>
<header><div><b>WIZARD’S CHESSMEN　/　M3.3B</b><h1>Tiếng đá trên bàn cờ</h1>
<p>So tiếng trượt của Hậu với từng đường đi. Vạch cam đánh dấu các mốc chuyển động. Mỗi hàng dùng thang thời gian riêng, tính từ lúc quân bắt đầu đi.</p>
<a href="../../../../m31/${take}/index.html">Mở bàn cờ ↗</a></div>
<video controls playsinline preload="auto" poster="../f46.jpg" src="../exd5.mp4"></video></header>
${rows.join('')}
<script>
const players=document.querySelectorAll('audio,video')
for(const player of players){
  player.onplay=()=>{
    for(const p of players)if(p!==player)p.pause()
    const cursor=player.parentElement.querySelector('i')
    if(!cursor)return
    function tick(){
      cursor.style.display=player.ended?'none':'block'
      cursor.style.left=100*player.currentTime/player.duration+'%'
      if(!player.paused)requestAnimationFrame(tick)
    }
    tick()
  }
}
</script></html>`)
console.log(fileURLToPath(out))
