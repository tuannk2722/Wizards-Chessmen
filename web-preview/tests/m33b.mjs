import { chromium } from 'playwright-core'
import { Chess } from 'chess.js'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gameDir, runtime } from '../scripts/m31-lock.mjs'
import { clip } from '../pawn/attack.ts'

const [take=runtime.take,run='qa1']=process.argv.slice(2)
const dir=gameDir(take)
assert.match(run,/^qa[a-z0-9_-]{0,38}$/i)
const base=new URL('../../artifacts/m33b/r1/',import.meta.url)
const out=new URL(run+'/',base)
const path=name=>fileURLToPath(new URL(name,out))
await mkdir(base,{recursive:true})
await mkdir(out)
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'})
const errors=[], chess=new Chess(), results={take,chrome:browser.version(),errors,moves:[],fights:[]}
const shot=name=>page.screenshot({path:path(name+'.jpg'),quality:94})
const click=name=>page.getByRole('button',{name,exact:true}).click()
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:20000})
const audioLog=()=>page.evaluate(()=>probe.log)
const clear=()=>page.evaluate(()=>{probe.frames=[];probe.log=[]})
const distance=(v,s)=>Math.hypot(v[0]-(s.charCodeAt(0)-100.5)*70,v[2]-(4.5-s[1])*70)

// Observe the production file without a game-side test API. Sample the audio
// device at render time, not at Playwright's (possibly delayed) poll time.
function observe(){
  const p=window.probe={frames:[],log:[],live:new Set()}
  const proto=AudioBufferSourceNode.prototype, gains=new WeakMap()
  const connect=proto.connect
  proto.connect=function(...args){
    if(args[0] instanceof GainNode)gains.set(this,args[0])
    return connect.apply(this,args)
  }
  const start=proto.start, stop=proto.stop
  proto.start=function(when=0,offset=0,...rest){
    start.call(this,when,offset,...rest)
    p.source=this
    const {currentTime:now}=this.context
    const buffer=this.buffer
    const event={when,now,offset,rate:this.playbackRate.value,duration:buffer.duration,
      gain:gains.get(this)?.gain.value,overlap:p.live.size}
    p.live.add(this)
    p.log.push(event)
    let last=-1, peak=0
    for(let i=0;i<buffer.numberOfChannels;i++){
      const x=buffer.getChannelData(i)
      for(let j=0;j<x.length;j++){
        peak=Math.max(peak,Math.abs(x[j]))
        if(Math.abs(x[j])>.001 && j>last)last=j
      }
    }
    event.peak=peak
    event.last=(last+1)/buffer.sampleRate
    this.addEventListener('ended',()=>{
      event.ended=this.context.currentTime
      p.live.delete(this)
    })
  }
  proto.stop=function(...args){
    if(p.live.delete(this))p.log.at(-1).stop=this.context.currentTime
    return stop.apply(this,args)
  }
  window.__THREE_DEVTOOLS__=new EventTarget()
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:gl})=>{
    if(!gl.isWebGLRenderer)return
    const render=gl.render
    Object.assign(p,{gl,men(){
      const men=[]
      this.scene.traverse(node=>{
        const s=node.userData.square
        if(!s)return
        const {x,y,z}=node.position
        const centered=Math.hypot(x-(s.charCodeAt(0)-100.5)*.07,y,z-(4.5-s[1])*.07)<1e-6
        if(!node.visible || !centered || node.children.some(m=>m.material?.opacity<1))men.push('pending')
        else men.push(node.name+s)
      })
      return men.sort()
    }})
    gl.render=function(scene,cam){
      const now=performance.now(), audio=p.source?.context.currentTime
      render.call(this,scene,cam)
      if(gl.getRenderTarget())return
      Object.assign(p,{scene,cam})
      const stage=scene.getObjectByName('Pawn × Pawn')
      if(!stage || !p.attacker)return
      const attacker=p.attacker
      const shards=stage.getObjectByName('PawnShards')
      const pos=attacker.getWorldPosition(scene.position.clone()).multiplyScalar(1000).toArray()
      const live=shards.visible ? shards.children.filter(n=>n.visible).length : 0
      const dust=stage.children.filter(o=>o.isInstancedMesh && o.visible).map(o=>o.count)
      p.frames.push({now,audio,pos,live,dust,victim:p.victim.visible,eye:cam.position.toArray(),calls:gl.info.render.calls})
      p.capture?.(render,stage)
    }
  })
}

async function controls(){
  await setup('e4 d5')
  await settings(.5)
  await play('exd5')
  await wait(()=>probe.frames.some(f=>f.pos[1]>40))
  await click('Tạm dừng')
  const pose=()=>page.evaluate(()=>probe.frames.at(-1))
  const frozen=await pose()
  await page.waitForTimeout(200)
  assert.deepEqual((await pose()).pos,frozen.pos)
  assert.equal(await page.evaluate(()=>probe.live.size),0)
  await page.mouse.move(420,360)
  await page.mouse.down()
  await page.mouse.move(530,390,{steps:4})
  await page.mouse.up()
  await wait(eye=>probe.frames.at(-1).eye.some((x,i)=>x!==eye[i]),frozen.eye)
  await shot('pause')
  await click('Trình diễn')
  await page.locator('input[type=range]').press('ArrowLeft')
  await page.keyboard.press('Escape')
  await click('Tiếp tục')
  await wait(()=>probe.frames.some(f=>f.live))
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.getByRole('button',{name:'Tiếp tục'}).waitFor()
  results.pause=await audioLog()
  assert.equal(results.pause.length,2)
  const [first,second]=results.pause
  assert.ok(Math.abs(first.gain-.8)<1e-5 && Math.abs(second.gain-.75)<1e-5)
  assert.ok(second.offset>0 && Math.abs(second.offset-(first.stop-first.now)*first.rate-first.offset)<.06)
  assert.ok(second.stop>second.now)
  await shot('hidden')
  await click('Bỏ qua')
  await verify()
  await setup('e4 d5')
  await settings(1,'Máy quay điện ảnh')
  const eye=await page.evaluate(()=>probe.cam.position.toArray())
  await play('exd5')
  await wait(()=>probe.frames.some(f=>f.live))
  assert.deepEqual((await pose()).eye,eye)
  await shot('no-camera')
  await restart()
  await settings(2,'Máy quay điện ảnh')
  await settings(null,'Tắt âm')
  await setup('e4 d5')
  await play('exd5')
  await verify()
  assert.deepEqual(await audioLog(),[])
  assert.ok(await page.evaluate(()=>probe.frames.some(f=>f.live)))
  await settings(1,'Tắt âm')
}

async function missingAssets(){
  // Corrupt one optional asset at a time, keeping the signed-off models intact.
  await page.addInitScript(()=>{
    let pack
    Object.defineProperty(window,'models',{configurable:true,get:()=>pack,set:data=>{
      if(location.hash==='#missing-chips')delete data['fracture/chips.glb']
      if(location.hash==='#missing-sound')data['pawn.f32']='AAAAAA=='
      pack=data
    }})
  })
  for(const key of ['missing-chips','missing-sound']){
    await page.goto(new URL('index.html?'+key+'#'+key,dir).href)
    await wait(()=>window.probe?.scene?.getObjectByName('Board64') && !document.querySelector('.loading'))
    chess.reset()
    await setup('e4 d5')
    await settings(2)
    await play('exd5')
    await page.locator('.mode').waitFor()
    await wait(()=>probe.men().includes('wpd5') && probe.men().length===31)
    const sound=key==='missing-sound'
    assert.match(await page.locator('.error').innerText(),sound?/âm thanh/:/nước đi nhanh/)
    assert.equal(await page.evaluate(()=>probe.frames.some(f=>f.live===12)),sound)
    if(sound)assert.deepEqual(await audioLog(),[])
    results[key]=true
  }
}
async function noDevice(){
  await page.addInitScript(()=>Object.defineProperty(window,'AudioContext',{value:undefined}))
  await page.goto(new URL('index.html',dir).href)
  await wait(()=>window.probe?.scene?.getObjectByName('Board64') && !document.querySelector('.loading'))
  chess.reset()
  await click('Đi tức thì')
  for(const san of ['e4','d5']){await play(san);await verify()}
  await click('Đi tức thì')
  await settings(2)
  await play('exd5')
  await page.locator('.mode').waitFor()
  assert.deepEqual(await audioLog(),[])
  await wait(()=>probe.frames.some(f=>f.live) && !probe.scene.getObjectByName('Pawn × Pawn'))
  assert.ok(await page.evaluate(()=>probe.men().includes('wpd5') && probe.men().length===31))
  results.noDevice=await page.locator('.error').allTextContents()
  await shot('no-device')
}
async function square(s){
  const [x,y]=await page.evaluate(s=>{
    const {gl,scene,cam}=probe
    const r=gl.domElement.getBoundingClientRect()
    const v=scene.position.clone().set((s.charCodeAt(0)-100.5)*.07,0,(4.5-s[1])*.07).project(cam)
    return [r.x+(1+v.x)*r.width/2,r.y+(1-v.y)*r.height/2]
  },s)
  await page.mouse.click(x,y)
}
async function verify(){
  await page.locator('.mode').waitFor()
  const expected=chess.board().flat().filter(Boolean).map(o=>o.color+o.type+o.square).sort()
  assert.deepEqual(await page.locator('.moves b').evaluateAll(c=>c.map(b=>b.dataset.san)),chess.history())
  await wait(({side,expected})=>!probe.scene.getObjectByName('Pawn × Pawn') && !probe.live.size &&
    Math.sign(probe.cam.position.z)===side && JSON.stringify(probe.men())===JSON.stringify(expected),
    {side:chess.turn()==='w'?1:-1,expected})
  assert.deepEqual(await page.locator('.error').allTextContents(),[])
}
async function settings(speed,option){
  await click('Trình diễn')
  if(speed)await page.locator('select').selectOption(String(speed))
  if(option)await click(option)
  await page.keyboard.press('Escape')
}
async function restart(){
  await click('Chơi lại')
  await click('Ván mới')
  chess.reset()
  await verify()
}
async function play(san){
  const move=chess.move(san)
  const {from,to}=move
  const victim=move.isEnPassant()?to[0]+from[1]:to
  if(move.captured){
    await page.evaluate(({from,victim})=>probe.scene.traverse(n=>{
      if(n.userData.square===from)probe.attacker=n
      if(n.userData.square===victim)probe.victim=n
    }),{from,victim})
  }
  await square(from)
  await square(to)
  return {move,victim}
}
async function setup(line){
  await restart()
  await clear()
  await click('Đi tức thì')
  for(const san of line.split(' ')){await play(san);await verify()}
  await click('Đi tức thì')
  assert.deepEqual(await audioLog(),[])
}
function fullSound(log,speed){
  assert.equal(log.length,1,JSON.stringify(log))
  const [node]=log
  assert.equal(node.rate,speed)
  assert.equal(node.overlap,0)
  assert.ok(node.offset<.055,JSON.stringify(node))
  const start=Math.max(node.when,node.now)-node.offset/speed
  const played=((node.stop??node.ended)-start)*speed
  assert.ok(node.peak>0 && node.peak<=1 && played>=node.last-.025,JSON.stringify({node,played}))
  return start
}
async function move(san){
  await clear()
  await play(san)
  await verify()
  const log=await audioLog()
  results.moves.push({san,log})
  fullSound(log,1)
}
async function fight(san,speed){
  await settings(speed)
  await clear()
  const {move,victim}=await play(san)
  await verify()
  const {frames,log}=await page.evaluate(()=>({frames:probe.frames,log:probe.log}))
  const row={san,history:chess.history(),speed,victim,frames,log}
  results.fights.push(row)
  const start=fullSound(log,speed)
  const hit=frames.findIndex(f=>f.live), land=frames.findIndex((f,i)=>i>hit && f.pos[1]<.001)
  assert.ok(hit>0 && land>hit)
  assert.equal(frames.filter((f,i)=>f.live && !frames[i-1]?.live).length,1)
  assert.ok(frames.every((f,i)=>f.victim===(i<hit)))
  assert.equal(frames[hit].live,12)
  assert.equal(frames.at(-1).live,0)
  assert.ok(frames.slice(0,hit).some(f=>f.dust.length) && frames.slice(land).some(f=>f.dust.length))
  assert.deepEqual(frames.at(-1).dust,[])
  assert.ok(Math.max(...frames.map(f=>f.pos[1]))>100)
  assert.ok(distance(frames[hit].pos,victim)<.01 && distance(frames[land].pos,victim)<.01)
  assert.ok(frames.slice(land).every(f=>Math.abs(f.pos[1])<.001))
  assert.ok(distance(frames.at(-1).pos,move.to)<.01)
  assert.ok(Math.abs(frames[hit].eye[2])<.6)
  const gaps=frames.slice(1).map((f,i)=>f.now-frames[i].now)
  const lag=(i,key)=>1000*(frames[i].audio-start-key/clip.fps/speed)
  row.metrics={fps:1000*gaps.length/(frames.at(-1).now-frames[0].now),
    p95:gaps.toSorted((a,b)=>a-b)[Math.floor(gaps.length*.95)],impactGap:gaps[hit-1],
    impactMs:lag(hit,clip.impact),landMs:lag(land,clip.land)}
  console.log(san,speed,row.metrics)
  assert.ok(Math.abs(row.metrics.impactMs)<120 && Math.abs(row.metrics.landMs)<120)
  await shot(san+'-'+speed+'-end')
}

// Separate fixed-step pass for contact inspection. Use the actual buffer
// saved during live playback. Encoding must not affect the real-time metrics.
async function record(){
  await setup('e4 d5')
  await settings(1,'Tắt âm')
  await mkdir(new URL('angles/',out))
  const frames=[], angles=[]
  await page.exposeFunction('saveJpeg',(key,base64)=>{
    const bytes=Buffer.from(base64,'base64')
    if(typeof key==='number')frames[key]=bytes
    else {
      angles.push(bytes)
      return writeFile(path(key+'.jpg'),bytes)
    }
  })
  await page.evaluate(clip=>{
    const clock=probe.scene.__r3f.root.getState().clock
    let frame=-1
    clock.getDelta=()=>frame<0 ? 0 : (frame===0?1.00000001:1)/clip.fps
    const pending=[]
    const canvas=document.createElement('canvas')
    const ctx=canvas.getContext('2d')
    canvas.width=probe.gl.domElement.width
    canvas.height=probe.gl.domElement.height
    // The game renders transparent pixels over a CSS gradient. JPEG has no alpha.
    const backdrop=ctx.createRadialGradient(.49*canvas.width,.44*canvas.height,0,
      .49*canvas.width,.44*canvas.height,.7*canvas.width)
    for(const [t,c] of [[0,'#3f5348'],[.35,'#243e35'],[.63,'#112620'],[.94,'#071614']])backdrop.addColorStop(t,c)
    probe.capture=(render)=>{
      const {gl,scene,cam,attacker}=probe
      const save=k=>{
        ctx.fillStyle=backdrop
        ctx.fillRect(0,0,canvas.width,canvas.height)
        ctx.drawImage(gl.domElement,0,0)
        pending.push(saveJpeg(k,canvas.toDataURL('image/jpeg',.96).split(',')[1]))
      }
      save(++frame)
      const mesh=attacker.children[0]
      let extent=0
      const v=scene.position.clone()
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).project(cam)
        extent=Math.max(extent,Math.abs(v.x),Math.abs(v.y))
      }
      probe.frames.at(-1).extent=extent
      if([43,44,46,49,52].includes(frame)){
        const center=attacker.position.clone().setY(.055)
        for(const angle of [0,35,90,180,270]){
          const eye=cam.clone()
          const a=angle*Math.PI/180
          eye.position.set(.235*Math.sin(a),.09,.235*Math.cos(a)).add(center)
          eye.fov=38
          eye.zoom=1
          eye.updateProjectionMatrix()
          eye.lookAt(center)
          render.call(gl,scene,eye)
          save('angles/'+frame+'-'+angle)
        }
      }
      if(frame===clip.end-1){
        delete probe.capture
        Promise.all(pending).then(()=>probe.saved=true)
      }
    }
  },clip)
  await play('exd5')
  await page.waitForFunction(()=>probe.saved,null,{timeout:60000})
  results.fixed=await page.evaluate(()=>probe.frames.filter(f=>f.extent))
  assert.equal(results.fixed.length,clip.end)
  assert.ok(results.fixed[43].victim && results.fixed[44].live===12)
  assert.ok(Math.abs(results.fixed[44].pos[1]-59)<.005 && results.fixed[49].pos[1]<.001)
  results.extent=Math.max(...results.fixed.map(f=>f.extent))
  const pcm=await page.evaluate(()=>{
    const buf=probe.opening
    const interleaved=new Float32Array(buf.length*buf.numberOfChannels)
    for(let c=0;c<buf.numberOfChannels;c++){
      const samples=buf.getChannelData(c)
      for(let i=0;i<buf.length;i++)interleaved[i*buf.numberOfChannels+c]=samples[i]
    }
    return {rate:buf.sampleRate,channels:buf.numberOfChannels,bytes:new Uint8Array(interleaved.buffer).toBase64()}
  })
  const ffmpeg=(args,input)=>execFileSync('ffmpeg',['-v','error',...args],{cwd:path('.'),input})
  ffmpeg(['-f','f32le','-ar',String(pcm.rate),'-ac',String(pcm.channels),'-i','pipe:0','exd5.wav'],Buffer.from(pcm.bytes,'base64'))
  ffmpeg(['-framerate',String(clip.fps),'-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-i','exd5.wav',
    '-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','exd5.mp4'],Buffer.concat(frames))
  const keys=[0,18,23,28,38,41,43,44,45,46,47,48,49,52,58,83]
  for(const i of keys)await writeFile(path('f'+i+'.jpg'),frames[i])
  for(const [file,images,grid] of [['contact',keys.map(i=>frames[i]),4],['angles',angles,5]]){
    assert.equal(images.length,grid*grid)
    ffmpeg(['-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-vf','scale=390:-2,tile='+grid+'x'+grid,
      '-frames:v','1','-q:v','2',file+'.jpg'],Buffer.concat(images))
  }
  console.log('Max projected extent',results.extent)
  assert.ok(results.extent<1)
}

try{
  page.on('pageerror',e=>errors.push(e.stack?.slice(0,600)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  page.on('requestfailed',r=>errors.push(r.failure()?.errorText))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
  await page.addInitScript(observe)
  await page.goto(new URL('index.html',dir).href)
  await wait(()=>window.probe?.scene?.getObjectByName('Board64') && !document.querySelector('.loading'))
  await verify()
  results.gpu=await page.evaluate(()=>{
    const gl=probe.gl.getContext()
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  assert.deepEqual(await audioLog(),[])
  await move('e4')
  await move('d5')
  await shot('before')
  await fight('exd5',1)
  await page.evaluate(()=>{probe.opening=probe.source.buffer})
  await setup('e4 d5 Nc3')
  await fight('dxe4',2)
  await setup('e4 a6 e5 d5')
  await fight('exd6',.5)
  await setup('a3 e5 a4 e4 d4')
  await fight('exd3',1)
  await setup('e4 d5 d4 e5')
  await fight('exd5',.5)
  await controls()
  await restart()
  await move('Nf3')
  await restart()
  for(const san of 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 d6 O-O Be7 Re1 O-O Qe2 Re8 Kh1'.split(' '))await move(san)
  await record()
  await missingAssets()
  await noDevice()
  assert.deepEqual(errors,[])
  console.log('OK',path('result.json'))
} catch(error){
  await shot('failure')
  results.failure=await page.evaluate(()=>({log:probe?.log,frames:probe?.frames,men:probe?.men(),text:document.body.innerText})).catch(()=>null)
  console.error(chess.history(),results.failure?.log,errors)
  throw error
} finally{
  await writeFile(path('result.json'),JSON.stringify(results,null,2))
  await browser.close()
}
