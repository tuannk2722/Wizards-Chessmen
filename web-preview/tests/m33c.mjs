import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
import { cpus,release } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Chess } from 'chess.js'
import { chromium } from 'playwright-core'
import { Box3,Triangle,Vector3 } from 'three'
import { gameDir, runtime } from '../scripts/m31-lock.mjs'
import { clip } from '../pawn/attack.ts'
import { hash } from '../scripts/glb.mjs'
import { capture } from './m33c-video.mjs'

const [take=runtime.take,run='qa1',mode='full']=process.argv.slice(2)
assert.match(run,/^qa[a-z0-9_-]{0,38}$/i)
assert.ok(['full','live','cycles','controls','video','profile'].includes(mode))
const dir=gameDir(take)
const manifest=JSON.parse(await readFile(new URL('manifest.json',dir)))
const {combat,thronePawn}=manifest
const base=new URL('../../artifacts/m33c/',import.meta.url), out=new URL(run+'/',base)
const path=name=>fileURLToPath(new URL(name,out))
await mkdir(base,{recursive:true})
await mkdir(out)
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'})
const chess=new Chess(), errors=[]
const result={take,mode,chrome:browser.version(),cpu:cpus()[0].model,os:release(),errors,live:[],cycles:[],video:{}}
const shot=name=>page.screenshot({path:path(name+'.jpg'),quality:94})
const click=name=>page.getByRole('button',{name,exact:true}).click()
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:30000})
const samples=()=>page.evaluate(()=>({frames:probe.frames,audio:probe.audio}))
const opening='e4 d5 exd5', reverse=opening+' Qxd5 c4 a6'

// Read the presented scene at submission time. Keep the game files unchanged.
function observe(){
  const p=window.probe={frames:[],audio:[],live:new Set()}
  const proto=AudioBufferSourceNode.prototype
  const start=proto.start,stop=proto.stop
  proto.start=function(when=0,offset=0,...args){
    start.call(this,when,offset,...args)
    const entry={when,offset,rate:this.playbackRate.value,now:this.context.currentTime,overlap:p.live.size}
    p.audio.push(entry)
    p.source=this
    p.live.add(this)
    this.addEventListener('ended',()=>{
      entry.end=this.context.currentTime
      p.live.delete(this)
    })
  }
  proto.stop=function(...args){
    if(p.live.delete(this))p.audio.at(-1).stop=this.context.currentTime
    return stop.apply(this,args)
  }
  window.__THREE_DEVTOOLS__=new EventTarget()
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:gl})=>{
    if(!gl.isWebGLRenderer)return
    p.gl=gl
    p.men=()=>{
      const men=[]
      p.scene.traverse(o=>{
        const s=o.userData.square
        if(!s)return
        const {x,y,z}=o.position
        const off=Math.hypot(x-(s.charCodeAt(0)-100.5)*.07,y,z-(4.5-s[1])*.07)
        const up=o.position.clone().set(0,1,0).applyQuaternion(o.quaternion)
        const ready=o.visible && off<1e-6 && up.y>.99999 && o.children.every(m=>m.material?.opacity===1)
        men.push(ready?o.name+s:'pending '+s)
      })
      return men.sort()
    }
    const render=gl.render
    gl.render=function(scene,cam){
      const now=performance.now(), time=p.source?.context.currentTime
      render.call(this,scene,cam)
      if(gl.getRenderTarget())return
      Object.assign(p,{scene,cam})
      const stage=scene.children.find(o=>o.name===p.pair)
      if(!stage)return
      const q=p.pair==='Queen × Pawn'
      const actor=q ? stage.getObjectByName('ThroneMesh') : p.attacker
      const target=q ? stage.getObjectByName('DefendingPawn') : p.victim
      const pieces=stage.getObjectByName(q?'Shards':'QueenShards')
      const live=pieces.visible?pieces.children.filter(c=>c.visible).length:0
      const pos=actor.getWorldPosition(scene.position.clone()).multiplyScalar(1000).toArray()
      const dust=q?stage.getObjectByName('Dust').visible:stage.children.some(o=>o.visible && o.isInstancedMesh)
      const {calls,triangles}=gl.info.render
      p.frames.push({now,time,pos,live,dust,victim:target.visible,eye:cam.position.toArray(),calls,triangles})
      p.capture?.({stage,actor,target,pieces,render})
    }
  })
}

let documentId=0
async function load(hash=''){
  chess.reset()
  const t=performance.now()
  await page.goto(new URL('index.html?run='+(++documentId)+'#'+hash,dir).href)
  await wait(()=>window.probe?.scene?.getObjectByName('Board64') && !document.querySelector('.loading'))
  await verify()
  return performance.now()-t
}
async function verify(warning){
  await page.locator('.mode').waitFor()
  const expected=chess.board().flat().filter(Boolean).map(o=>o.color+o.type+o.square).sort()
  assert.deepEqual(await page.locator('.moves b').evaluateAll(c=>c.map(b=>b.dataset.san)),chess.history())
  await wait(({side,expected})=>!probe.scene.children.some(o=>o.name.includes(' × ')) &&
    !probe.live.size && Math.sign(probe.cam.position.z)===side && JSON.stringify(probe.men())===JSON.stringify(expected),
    {side:chess.turn()==='w'?1:-1,expected})
  if(warning)assert.match(await page.locator('.error').innerText(),warning)
  else assert.deepEqual(await page.locator('.error').allTextContents(),[])
}
async function settings(speed,flag){
  await click('Trình diễn')
  if(speed)await page.locator('select').selectOption(String(speed))
  if(flag)await click(flag)
  await page.keyboard.press('Escape')
}
async function play(san){
  const move=chess.move(san)
  const {from,to,piece,captured}=move
  const pair=piece==='q' && captured==='p'?'Queen × Pawn':piece==='p' && captured==='q'?'Pawn × Queen':null
  const xy=await page.evaluate(({from,to,pair})=>{
    const {scene,cam,gl}=probe
    Object.assign(probe,{frames:[],audio:[],pair})
    scene.traverse(o=>{
      if(o.userData.square===from)probe.attacker=o
      if(o.userData.square===to)probe.victim=o
    })
    const r=gl.domElement.getBoundingClientRect()
    return [from,to].map(s=>{
      const v=scene.position.clone().set((s.charCodeAt(0)-100.5)*.07,0,(4.5-s[1])*.07).project(cam)
      return [r.x+(1+v.x)*r.width/2,r.y+(1-v.y)*r.height/2]
    })
  },{from,to,pair})
  for(const [x,y] of xy)await page.mouse.click(x,y)
  return move
}
async function restart(){
  await click('Chơi lại')
  await click('Ván mới')
  chess.reset()
  await verify()
}
async function setup(line){
  await restart()
  await click('Đi tức thì')
  for(const san of line.split(' ')){
    await play(san)
    await verify()
    assert.deepEqual(await samples(),{frames:[],audio:[]})
  }
  await click('Đi tức thì')
}
function check(frames,queen){
  const hits=frames.filter((f,i)=>f.live && !frames[i-1]?.live)
  assert.equal(hits.length,1)
  assert.ok(hits[0].live>0 && hits[0].live<=(queen?12:20))
  const i=frames.indexOf(hits[0])
  assert.ok(i>0 && frames.slice(i,i+3).some(f=>f.dust))
  assert.ok(frames.every((f,j)=>f.victim===(j<i) && f.pos.every(Number.isFinite)))
  assert.equal(frames.at(-1).live,0)
  assert.equal(frames.at(-1).dust,false)
  if(!queen){
    assert.ok(Math.max(...frames.map(f=>f.pos[1]))>110)
    assert.ok(frames.slice(i).some(f=>f.pos[1]<.001))
  }
  return i
}

async function fight(san,speed,kind){
  await settings(speed)
  const count=chess.board().flat().filter(Boolean).length
  const {piece,before,after}=await play(san)
  await verify()
  const {frames,audio}=await samples(), q=piece==='q'
  const row={san,speed,kind,count,before,after,viewport:page.viewportSize(),frames,audio}
  result.live.push(row)
  const hit=check(frames,q)
  assert.ok(audio.length && audio.every(e=>e.rate===speed && !e.overlap))
  if(q && kind!=='far')assert.ok(audio.every(e=>e.offset>3.4))
  const peak=q?(combat.audio.impactStart+combat.audio.impactPeak)/combat.audio.rate:clip.impact/clip.fps
  const onsets=audio.map(e=>({at:Math.max(e.when,e.now)+(peak-e.offset)/speed,end:e.stop??e.end,start:e.now}))
    .filter(e=>e.at>=e.start && e.at<=e.end)
  assert.equal(onsets.length,1,JSON.stringify(audio))
  const gaps=frames.slice(1).map((f,i)=>f.now-frames[i].now)
  const metrics=row.metrics={fps:1000*gaps.length/(frames.at(-1).now-frames[0].now),
    p95:gaps.toSorted((a,b)=>a-b)[Math.floor(gaps.length*.95)],impactGap:gaps[hit-1],
    impactMs:1000*(frames[hit].time-onsets[0].at),peakCalls:Math.max(...frames.map(f=>f.calls)),
    peakTriangles:Math.max(...frames.map(f=>f.triangles))}
  if(!q){
    const land=frames.slice(hit).find(f=>f.pos[1]<.001)
    metrics.landMs=1000*(land.time-onsets[0].at-(clip.land-clip.impact)/clip.fps/speed)
  }
  console.log(san,speed,count,metrics)
  assert.ok(Math.abs(metrics.impactMs)<120 && Math.abs(metrics.landMs??0)<120)
  await shot('end-'+result.live.length)
}

async function live(){
  for(const san of opening.split(' ')){await play(san);await verify()}
  await shot('before')
  await fight('Qxd5',1,'far')
  for(const san of ['c4','a6']){await play(san);await verify()}
  await fight('cxd5',1)
  await setup(opening+' Qxd5 c4')
  await fight('Qxc4',.5,'diagonal')
  await setup('d4 e5 Qd3 a6 Qe4 d6')
  await fight('Qxe5+',2,'straight')
  await setup('d4 e5 a3 exd4 Qxd4 c5 a4')
  await fight('cxd4',.5)
  await setup('g4 d5 e3 Qd6 g5 Qh6')
  await fight('gxh6',2)
  await setup('e4 h5')
  await fight('Qxh5',1,'far')
  await page.setViewportSize({width:960,height:720})
  await setup('e4 h5')
  await fight('Qxh5',1,'far')
  await page.setViewportSize({width:1280,height:800})
}

// Keep the same page, models, lighting, audio and camera code. Compare
// full shadow redraws with depth reuse in both orders, without readPixels.
async function profile(){
  await page.evaluate(()=>{
    const {gl,scene}=probe
    const cache=scene.getObjectByName('Static shadows')
    if(!cache)throw Error('Thiếu bộ nhớ đệm bóng')
    const layers=scene.children.find(o=>o.isDirectionalLight && o.castShadow).shadow.camera.layers
    const draw=gl.render
    gl.render=function(scene,cam){
      if(!cache.visible || probe.reuse)return draw.call(this,scene,cam)
      const mask=layers.mask
      cache.visible=false
      layers.set(0)
      try{return draw.call(this,scene,cam)}
      finally{layers.mask=mask;cache.visible=true}
    }
  })
  for(const reuse of [false,true,true,false]){
    await page.evaluate(value=>{probe.reuse=value},reuse)
    await setup(opening)
    await fight('Qxd5',1,'far')
    for(const san of ['c4','a6']){await play(san);await verify()}
    await fight('cxd5',1)
    for(const row of result.live.slice(-2)){
      row.reuse=reuse
      const triangles=row.frames.map(f=>f.triangles).sort((a,b)=>a-b)
      row.metrics.medianTriangles=triangles[Math.floor(triangles.length/2)]
    }
  }
  for(const san of ['Qxd5','cxd5']){
    const rows=result.live.filter(row=>row.san===san)
    assert.ok(rows.every(r=>r.before===rows[0].before && r.after===rows[0].after))
    const counts=reuse=>rows.filter(r=>r.reuse===reuse).map(r=>r.metrics.medianTriangles)
    assert.ok(Math.max(...counts(true))<Math.min(...counts(false)))
  }
}

async function controls(){
  for(const [line,san] of [[opening,'Qxd5'],[reverse,'cxd5']]){
    await setup(line)
    await settings(.5)
    await play(san)
    await wait(()=>probe.frames.at(-1)?.pos[1]>30)
    await click('Tạm dừng')
    await wait(()=>!probe.live.size)
    const frozen=(await samples()).frames.at(-1)
    await page.waitForTimeout(200)
    assert.deepEqual((await samples()).frames.at(-1).pos,frozen.pos)
    await page.mouse.move(400,350)
    await page.mouse.down()
    await page.mouse.move(490,380,{steps:4})
    await page.mouse.up()
    await wait(eye=>probe.frames.at(-1).eye.some((x,i)=>x!==eye[i]),frozen.eye)
    await shot('pause-'+san)
    await settings(1)
    await click('Tiếp tục')
    await wait(()=>probe.frames.some(f=>f.live))
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true})
      document.dispatchEvent(new Event('visibilitychange'))
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.getByRole('button',{name:'Tiếp tục'}).waitFor()
    await wait(()=>!probe.live.size)
    await shot('tab-'+san)
    await click('Bỏ qua')
    await verify()
    const audio=(await samples()).audio
    assert.ok(audio.length>=2 && audio.at(-1).stop && audio.at(-1).rate===1)
    result['pause-'+san]=audio
    await setup(line)
    await settings(2,'Tắt âm')
    await settings(null,'Máy quay điện ảnh')
    const eye=await page.evaluate(()=>probe.cam.position.toArray())
    await play(san)
    await wait(()=>probe.frames.some(f=>f.live))
    await shot('wide-'+san)
    const wide=await samples()
    assert.deepEqual(wide.audio,[])
    assert.deepEqual(wide.frames.at(-1).eye,eye)
    await restart()
    await settings(1,'Máy quay điện ảnh')
    await settings(null,'Tắt âm')
  }
  // Simulate missing optional data only in this document. Confirm that a
  // broken victim pack doesn't disable a different attacker/target pair.
  await page.addInitScript(()=>{
    let pack
    Object.defineProperty(window,'models',{configurable:true,get:()=>pack,set:v=>{
      if(location.hash==='#queen')delete v['fracture/queen.glb']
      if(location.hash==='#pawn')delete v['fracture/chips.glb']
      pack=v
    }})
  })
  for(const name of ['queen','pawn']){
    await load(name)
    const queen=name==='queen'
    await setup(queen?reverse:opening)
    await settings(2)
    await play(queen?'cxd5':'Qxd5')
    await verify(/nước đi nhanh/)
    result['missing-'+name]=await page.locator('.error').innerText()
    assert.deepEqual((await samples()).frames,[])
    await setup(queen?opening:reverse)
    await play(queen?'Qxd5':'cxd5')
    await verify()
    check((await samples()).frames,queen)
  }
  console.log('pause, speed, drag, hidden, skip, mute, wide, restart, missing data')
}

async function cycles(){
  await settings(2,'Tắt âm')
  // A synthetic click may deliver pointermove and pointerdown in one frame,
  // never drawing the hover plane until a later cycle. Upload it explicitly
  // before tracking allocations so every sample covers the same resources.
  const canvas=await page.locator('canvas').boundingBox()
  const memory=()=>page.evaluate(()=>({...probe.gl.info.memory}))
  const before=await memory()
  await page.evaluate(()=>{
    const plane=probe.scene.children.find(o=>o.isMesh && o.renderOrder===4)
    const original=plane.onAfterRender
    plane.onAfterRender=function(...args){
      probe.hoverDrawn=true
      this.onAfterRender=original
      original.apply(this,args)
    }
  })
  await page.mouse.move(canvas.x+canvas.width/2,canvas.y+canvas.height/2)
  await wait(()=>probe.hoverDrawn)
  result.hover={before,after:await memory()}
  await page.mouse.move(0,0)
  // Long steps cross the impact without ever landing on its exact frame.
  // Query geometry counts only after React's deferred disposal of markings.
  await page.evaluate(()=>{probe.scene.__r3f.root.getState().clock.getDelta=()=>.12})
  for(let i=0;i<10;i++){
    await setup(opening)
    for(const san of ['Qxd5','c4','a6','cxd5']){
      await play(san)
      await verify()
      if(!san.includes('x'))continue
      const {frames,audio}=await samples()
      check(frames,san==='Qxd5')
      assert.deepEqual(audio,[])
      await page.evaluate(()=>new Promise(resolve=>requestIdleCallback(()=>resolve(),{timeout:500})))
      const current=await memory()
      result.cycles.push({i,san,frames:frames.length,memory:current})
      if(i>1)assert.deepEqual(current,result.cycles.at(-3).memory)
    }
  }
  console.log(result.cycles.length,'impacts')
}

// Evaluate the contact against triangles from Chrome's actual world matrices.
function measure({weapon,victim,chips,point}){
  function vectors(data){
    const xyz=new Float32Array(Uint8Array.from(Buffer.from(data,'base64')).buffer), points=[]
    for(let i=0;i<xyz.length;i+=3)points.push(new Vector3().fromArray(xyz,i))
    return points
  }
  const surface=vectors(victim), body=new Box3().setFromPoints(surface)
  const broken=new Box3().setFromPoints(vectors(chips))
  const contact=new Vector3().fromArray(point)
  const gap=mesh=>{
    const hit=new Vector3(), triangle=new Triangle()
    let best=Infinity
    for(let i=0;i<mesh.length;i+=3){
      triangle.set(mesh[i],mesh[i+1],mesh[i+2]).closestPointToPoint(contact,hit)
      best=Math.min(best,contact.distanceTo(hit))
    }
    return best
  }
  return {contact:contact.toArray(),weapon:gap(vectors(weapon)),victim:gap(surface),
    boundsError:Math.max(body.min.distanceTo(broken.min),body.max.distanceTo(broken.max))}
}

async function video(san,images){
  const q=san==='Qxd5'
  await setup(q?opening:reverse)
  const shift=thronePawn.far.impactFrame-combat.contact.impactFrame
  const marker=q?thronePawn.far.impactFrame+combat.delay+.21*30:clip.impact
  const end=q?230+combat.delay+shift+.21*30:clip.end
  const count=Math.ceil(end*2)
  await page.evaluate(capture,{q,marker,count,point:q?thronePawn.far.impactPoint:manifest.crown})
  await play(san)
  await page.waitForFunction(()=>probe.saved,null,{timeout:180000})
  await verify()
  const {frames}=await samples()
  const metric=measure(await page.evaluate(()=>probe.geometry))
  const hit=check(frames,q)
  metric.extent=Math.max(...frames.filter(f=>f.frame!==undefined).map(f=>Math.max(f.actor,f.target)))
  console.log(san,'contact (mm)',metric)
  result.video[san]={count,marker,metric,frames}
  assert.equal(frames[hit].live,q?12:20)
  assert.ok(Math.abs(frames[hit].frame-marker)<1e-5)
  assert.ok(metric.weapon<.05 && metric.victim<.05 && metric.boundsError<.05)
  if(!q){
    const land=frames.find(f=>Math.abs(f.frame-clip.land)<1e-5)
    assert.ok(Math.abs(frames[hit].pos[1]-metric.contact[1])<.01 && land.pos[1]<.001)
    assert.equal(await page.evaluate(()=>probe.throne),6)
  }
  const ffmpeg=(args,input,fps=60)=>execFileSync('ffmpeg',['-v','error','-framerate',String(fps),'-f','image2pipe','-vcodec','mjpeg','-i','pipe:0',
    ...args],{cwd:path('.'),input})
  const stills=q?[0,48,80,102,113,117,119,120,121,122,124,129,144,179,220,257]
    :[0,18,23,28,38,41,43,44,45,46,47,48,49,52,58,83]
  const angles=Array.from({length:25},(_,i)=>images.get('view'+i))
  for(const [suffix,grid,keys] of [['angles',5,angles],['contact',4,stills.map(i=>images.get(i*2))]]){
    ffmpeg(['-vf','scale=390:-2,tile='+grid+'x'+grid,'-frames:v','1','-q:v','2',san+'-'+suffix+'.jpg'],Buffer.concat(keys))
  }
  for(const key of ['touch','hit'])await writeFile(path(san+'-'+key+'.jpg'),images.get(key))
  const pack=q?'combat':'models'
  const raw=await readFile(new URL(pack+'.js',dir),'utf8')
  const data=JSON.parse(raw.slice(('window.'+pack+'=').length,-1))
  const pcm=Buffer.from(q?data.data['sound.f32']:data['pawn.f32'],'base64')
  assert.equal(hash(pcm),q?combat.audio.sha256:manifest['pawn.f32'].sha256)
  // Reproduce the game's lead and marker adjustment in the silence before the impact.
  const split=3*48000*8
  const aligned=q?Buffer.alloc(pcm.length+Math.round((.21*30+shift)*1600)*8):pcm
  if(q){
    pcm.copy(aligned,.21*48000*8,0,split)
    pcm.copy(aligned,split+aligned.length-pcm.length,split)
  }
  execFileSync('ffmpeg',['-v','error','-f','f32le','-ar','48000','-ac','2','-i','pipe:0',san+'.wav'],
    {cwd:path('.'),input:aligned})
  const sequence=Array.from({length:count},(_,i)=>images.get(i))
  const codec=['-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart']
  ffmpeg(['-i',san+'.wav',...codec,'-c:a','aac',san+'.mp4'],Buffer.concat(sequence))
  const slow=sequence.slice(Math.floor((marker-15)*2),Math.ceil((marker+20)*2))
  ffmpeg([...codec,san+'-slow.mp4'],Buffer.concat(slow),15)
  assert.ok(metric.extent<1,'Khung máy cắt quân tham chiến')
}

try{
  page.on('pageerror',e=>errors.push(e.stack?.slice(0,600)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  page.on('requestfailed',r=>errors.push(r.failure()?.errorText))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
  await page.addInitScript(observe)
  result.loadMs=await load()
  result.graphics=await page.evaluate(()=>{
    const {gl}=probe,ctx=gl.getContext()
    return {gpu:ctx.getParameter(ctx.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      dpr:gl.getPixelRatio(),shadows:gl.shadowMap.enabled,memory:gl.info.memory}
  })
  if(mode==='profile')await profile()
  if(mode==='full'||mode==='live')await live()
  if(mode==='full'||mode==='controls')await controls()
  if(mode==='full'||mode==='cycles'){
    await load()
    await cycles()
  }
  if(mode==='full'||mode==='video'){
    const images=new Map()
    await page.exposeFunction('saveImage',(id,jpg)=>{images.set(id,Buffer.from(jpg,'base64'))})
    for(const san of ['Qxd5','cxd5']){
      await load()
      await settings(1,'Tắt âm')
      await video(san,images)
      images.clear()
    }
  }
  assert.deepEqual(errors,[])
  console.log('OK',path('result.json'))
}catch(error){
  await shot('failure')
  result.failure=await page.evaluate(()=>({frames:probe.frames,audio:probe.audio,men:probe.men(),text:document.body.innerText})).catch(()=>null)
  console.error(chess.history(),result.failure?.audio,errors)
  throw error
}finally{
  await writeFile(path('result.json'),JSON.stringify(result,null,2))
  await browser.close()
}
