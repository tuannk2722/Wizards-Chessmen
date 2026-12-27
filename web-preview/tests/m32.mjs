import { chromium } from 'playwright-core'
import { fileURLToPath } from 'node:url'
import { mkdir,writeFile,readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { workDir } from '../scripts/m31-lock.mjs'
import { execFileSync } from 'node:child_process'
import { hash } from '../scripts/glb.mjs'
import { closestContact } from '../game/duel.ts'
const [take,run='combat-qa',mode='full']=process.argv.slice(2)
const dir=workDir(take)
assert.match(run,/^[a-z0-9_-]+$/i)
const out=new URL(run+'/',dir)
const {combat}=JSON.parse(await readFile(new URL('manifest.json',dir)))
assert.ok(['full','video','timing','opening'].includes(mode))
await mkdir(out)
const path=name=>fileURLToPath(new URL(name,out))
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'})
const errors=[], result={chrome:browser.version(),errors}
const click=name=>page.getByRole('button',{name,exact:true}).click()
const shot=async name=>page.screenshot({path:path(name+'.jpg'),quality:94})
const trial=new URL('m32.html',dir).href
const ready=()=>page.waitForFunction(()=>window.test?.scene?.getObjectByName('Board64')&&!document.querySelector('.loading'))
const wait=predicate=>page.waitForFunction(predicate,null,{timeout:20000})
async function square(s,hover=false){
  const [x,y]=await page.evaluate(s=>{
    const {scene,cam,gl}=window.test
    const r=gl.domElement.getBoundingClientRect()
    const p=scene.position.clone().set((s.charCodeAt(0)-100.5)*.07,0,(4.5-s[1])*.07).project(cam)
    return [r.x+(p.x+1)*r.width/2,r.y+(1-p.y)*r.height/2]
  },s)
  if(hover)await page.mouse.move(x,y)
  else await page.mouse.click(x,y)
}
const history=()=>page.locator('.moves b').evaluateAll(c=>c.map(b=>b.dataset.san))
const state=()=>page.evaluate(()=>test.stats())
async function restart(){
  await click('Chơi lại')
  await click('Ván mới')
  await wait(()=>!test.scene.getObjectByName('Queen × Knight') && document.querySelector('.mode'))
  assert.deepEqual(await history(),[])
  assert.deepEqual((await state()).men,result.start.men)
}
async function settings(speed,flag){
  await click('Trình diễn')
  if(speed)await page.locator('select').selectOption(String(speed))
  if(flag)await click(flag)
  await page.keyboard.press('Escape')
}
async function pause(){
  await click('Tạm dừng')
  await page.waitForTimeout(120)
  const f=await page.evaluate(()=>test.frames.at(-1))
  await page.waitForTimeout(160)
  assert.deepEqual(await page.evaluate(()=>test.frames.at(-1).chair),f.chair)
}
async function checkEnd(){
  await page.locator('.mode').waitFor()
  await wait(()=>!test.scene.getObjectByName('Queen × Knight'))
  assert.deepEqual((await state()).men,result.end.men)
  assert.deepEqual(await history(),['Qxe5'])
}
async function attack(){
  await square('b8')
  await square('e5')
  assert.deepEqual(await history(),['Qxe5'])
}
async function timing(){
  result.runs=[]
  for(const speed of [1,.5,2]){
    await settings(speed)
    await page.evaluate(()=>{test.frames=[];test.log.length=0})
    await attack()
    await page.locator('.mode').waitFor()
    const frames=await page.evaluate(()=>test.frames)
    const run=await state()
    assert.equal(run.men.e5[0],'bq')
    assert.deepEqual(await history(),['Qxe5'])
    assert.equal(frames.filter((f,i)=>f.live&&!frames[i-1]?.live).length,1)
    assert.equal(frames.at(-1).live,0)
    assert.ok(run.log.some(e=>e[0]==='start' && e[2]===speed))
    assert.equal(run.log.at(-1)[0],'stop')
    const i=frames.findIndex(f=>f.live)
    const gaps=frames.slice(1).map((f,j)=>f.now-frames[j].now)
    const ms=gaps.reduce((a,b)=>a+b)
    const row={speed,ms,fps:gaps.length*1000/ms,impact:gaps[i-1],next:gaps.slice(i,i+4),
      p95:gaps.toSorted((a,b)=>a-b)[Math.floor(gaps.length*.95)]}
    console.log(row)
    result.runs.push({...row,frames,log:run.log})
    await restart()
  }
}
async function record(){
  const raw=await readFile(new URL('combat.js',dir),'utf8')
  const pcm=Buffer.from(JSON.parse(raw.slice('window.combat='.length,-1)).data['sound.f32'],'base64')
  assert.equal(hash(pcm),combat.audio.sha256)
  const samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4)
  const peak=samples.reduce((best,x,i)=>Math.abs(x)>Math.abs(samples[best])?i:best,0)
  const contact=closestContact(combat.options.far,3*Math.PI/4)
  const marker=contact.impactFrame+combat.delay
  assert.equal(Math.floor(peak/2),Math.round((combat.contact.impactFrame+combat.delay)*1600))
  const shift=Math.round((contact.impactFrame-combat.contact.impactFrame)*1600)
  // Move only the impact and return in the quiet gap after the approach.
  const aligned=Buffer.alloc(pcm.length+shift*8)
  const split=3*48000*8
  pcm.copy(aligned,0,0,split)
  pcm.copy(aligned,split+shift*8,split)
  await settings(1,'Tắt âm')
  await mkdir(new URL('frames/',out))
  await page.exposeFunction('saveFrame',(name,data)=>writeFile(path(name+'.jpg'),Buffer.from(data,'base64')))
  await page.evaluate(({marker,contact})=>{
    const offset=.21*30, touch=marker+offset
    const clock=test.scene.__r3f.root.getState().clock
    const frames=Array.from({length:258},(_,i)=>i)
    const key=new Map([[touch-1,'before'],[touch-.001,'touch'],[touch+1e-7,'impact'],[touch+3,'after']])
    const queue=[...frames,...key.keys()].sort((a,b)=>a-b)
    let frame=0
    clock.getDelta=()=>test.frames.length && queue.length ? (queue[0]-frame)/30 : 0
    const render=test.gl.render
    const pending=[]
    test.gl.render=function(scene,cam){
      render.call(this,scene,cam)
      const stage=scene.getObjectByName('Queen × Knight')
      if(!stage || !queue.length)return
      frame=queue.shift()
      const name=key.get(frame)??'frames/'+String(frame).padStart(3,'0')
      const save=file=>pending.push(saveFrame(file,this.domElement.toDataURL('image/jpeg',.95).split(',')[1]))
      save(name)
      if(name==='impact'){
        const hit=stage.localToWorld(scene.position.clone().fromArray(contact.impactPoint))
        function gap(node){
          const v=hit.clone()
          let best=Infinity
          for(let i=0;i<node.geometry.attributes.position.count;i++){
            node.getVertexPosition(i,v).applyMatrix4(node.matrixWorld)
            best=Math.min(best,v.distanceTo(hit)*1000)
          }
          return best
        }
        const cells=stage.getObjectByName('Shards').children
        const error=cells.map((o,i)=>{
          const v=scene.position.clone().fromArray(test.centers[i]).multiplyScalar(contact.knightScale)
            .add(scene.position.clone().fromArray(contact.bindOffset))
            .applyAxisAngle(scene.position.clone().set(0,1,0),contact.knightYaw*Math.PI/180)
          v.z+=contact.attackReach
          return v.distanceTo(o.position)
        })
        test.contact={chair:gap(stage.getObjectByName('ThroneMesh')),horse:gap(stage.getObjectByName('horse')),
          maxPivot:Math.max(...error),count:cells.length}
      }
      if(name==='touch'){
        for(const [label,x,z] of [['front',0,260],['back',0,-230],['left',-240,40],['right',240,40],['angle',170,200]]){
          const eye=cam.clone()
          eye.position.copy(stage.localToWorld(scene.position.clone().set(x,120,z)))
          eye.lookAt(stage.localToWorld(scene.position.clone().set(0,45,38)))
          render.call(this,scene,eye)
          save(label)
        }
      }
      if(!queue.length)Promise.all(pending).then(()=>test.saved=true)
    }
  },{marker,contact})
  await page.evaluate(c=>test.centers=c,combat.cells.map(c=>c.center))
  await attack()
  await page.waitForFunction(()=>test.saved,null,{timeout:90000})
  result.contact=await page.evaluate(()=>test.contact)
  console.log(result.contact)
  const {chair,horse,maxPivot,count}=result.contact
  assert.ok(chair<3 && horse<3 && maxPivot<.001 && count===16)
  const ffmpeg=(args,input)=>execFileSync('ffmpeg',['-v','error',...args],{cwd:path('.'),input})
  ffmpeg(['-framerate','30','-i','frames/%03d.jpg','-f','f32le','-ar','48000','-ac','2','-i','pipe:0',
    '-af','adelay=210:all=1','-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p',
    '-c:a','aac','-movflags','+faststart','b8e5.mp4'],aligned)
  ffmpeg(['-i','before.jpg','-i','impact.jpg','-i','after.jpg','-filter_complex','hstack=inputs=3',
    '-frames:v','1','-q:v','2','contact.jpg'])
}
try{
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,800))})
  page.on('console',m=>{
    if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))errors.push(m.text().slice(0,200))
    if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,200))
  })
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
  await page.addInitScript(()=>{
    const log=[]
    const nativeStart=AudioBufferSourceNode.prototype.start
    const nativeStop=AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.start=function(...args){
      log.push(['start',performance.now(),this.playbackRate.value,...args])
      return nativeStart.apply(this,args)
    }
    AudioBufferSourceNode.prototype.stop=function(...args){
      log.push(['stop',performance.now()])
      return nativeStop.apply(this,args)
    }
    window.__THREE_DEVTOOLS__=new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:gl})=>{
      if(!gl.isWebGLRenderer)return
      const render=gl.render
      const test=window.test={gl,log,frames:[],stats(){
        const {scene,cam}=this
        const stage=scene.getObjectByName('Queen × Knight')
        const men={}
        scene.traverse(o=>{
          if(o.userData.square)men[o.userData.square]=[o.name,o.visible,...o.position.toArray(),o.rotation.y]
        })
        return {men,camera:[...cam.position.toArray(),cam.zoom],live:stage?.getObjectByName('Shards').children.length,
          dust:stage?.getObjectByName('Dust').visible,memory:{...gl.info.memory},log}
      }}
      gl.render=function(scene,cam){
        render.call(this,scene,cam)
        if(gl.getRenderTarget())return
        Object.assign(test,{scene,cam})
        const stage=scene.getObjectByName('Queen × Knight')
        if(!stage)return
        const shards=stage.getObjectByName('Shards')
        const chair=stage.getObjectByName('ThroneMesh')
        const origin=scene.position.clone()
        const p=stage.worldToLocal(chair.getWorldPosition(origin)).toArray()
        const now=performance.now()
        test.frames.push({now,chair:p,live:shards.children.length,dust:stage.getObjectByName('Dust').visible,
          victim:stage.getObjectByName('KnightRoot').parent.parent.visible,calls:gl.info.render.calls})
      }
    })
  })
  await page.goto(trial)
  await ready()
  result.start=await state()
  await shot('start')
  result.gpu=await page.evaluate(()=>{
    const gl=test.gl.getContext()
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  await click('Trình diễn')
  await shot('settings')
  await page.keyboard.press('Escape')
  if(mode==='video')await record()
  if(mode==='timing')await timing()
  if(mode==='opening')await adjacentFromOpening()
  if(mode==='full'){
    await playthrough()
  }
  assert.deepEqual(errors,[])
} catch(e){
  await shot('error')
  console.log((await page.locator('body').innerText()).slice(0,500),await state().catch(()=>null))
  throw e
} finally{
  await writeFile(path('result.json'),JSON.stringify(result,null,2))
  await browser.close()
}

async function adjacentFromOpening(){
  result.openings=[]
  for(const [from,speed] of [['c5',.5],['d5',2]]){
    await page.goto(new URL('index.html',dir).href)
    await ready()
    await click('Đi tức thì')
    for(const step of ['e2e4','b8c6','d1h5','d7d6','h5'+from,'a7a6']){
      await square(step.slice(0,2))
      await square(step.slice(2))
    }
    await click('Đi tức thì')
    await settings(speed)
    await shot(from+'-start')
    await square(from)
    await square('c6')
    await wait(()=>test.frames.length>2)
    if(speed===.5){
      await pause()
      assert.equal((await state()).log.length,0)
      await click('Tiếp tục')
    }
    await wait(()=>test.frames.some(f=>f.live))
    await shot(from+'-hit')
    await page.locator('.mode').waitFor()
    await shot(from+'-check')
    const stats=await state()
    const frames=await page.evaluate(()=>test.frames)
    assert.equal(frames.filter((f,i)=>f.live&&!frames[i-1]?.live).length,1)
    assert.equal((await history()).at(-1),'Qxc6+')
    assert.equal(stats.men.c6[0],'wq')
    assert.ok(Math.cos(stats.men.c6.at(-1)-3*Math.PI/4)>1-1e-8)
    assert.ok(Math.cos(stats.men.e8.at(-1)+Math.PI/4)>1-1e-8)
    const starts=stats.log.filter(e=>e[0]==='start')
    assert.ok(starts.length && starts.every(e=>e[2]===speed&&e[4]>3.4))
    assert.equal(stats.log.at(-1)[0],'stop')
    await square('b7')
    await square('c6')
    await page.locator('.mode').waitFor()
    assert.equal((await history()).at(-1),'bxc6')
    assert.ok(Math.abs((await state()).men.e8.at(-1))<1e-8)
    result.openings.push({from,speed,history:await history(),stats,frames})
    console.log('Qxc6+ bxc6',from,speed)
  }
}

async function playthrough(){
  await attack()
  await wait(()=>test.frames.length)
  await page.waitForTimeout(2400)
  await shot('lift')
  result.lift=await state()
  await wait(()=>test.frames.some(f=>f.live))
  await shot('strike')
  await page.locator('.mode').waitFor()
  result.frames=await page.evaluate(()=>test.frames)
  result.end=await state()
  const at=result.frames.findIndex(f=>f.live)
  result.impactMs=result.frames[at].now-result.frames[at-1].now
  const times=result.frames.slice(1).map((f,i)=>f.now-result.frames[i].now).sort((a,b)=>a-b)
  result.p95=times[Math.floor(times.length*.95)]
  result.fps=times.length*1000/times.reduce((a,b)=>a+b)
  console.log('impact',result.impactMs,result.fps,result.p95)
  assert.equal(result.frames[at].live,16)
  assert.ok(result.frames[at].dust&&!result.frames[at].victim)
  assert.ok(result.end.log.some(e=>e[0]==='start'))
  assert.equal(result.end.log.at(-1)[0],'stop')
  assert.equal(result.end.men.e5[0],'bq')
  for(const s of ['d5','e4','d4','g8','g1'])assert.deepEqual(result.end.men[s],result.start.men[s])
  await shot('end')
  await square('d4')
  await square('e5')
  await page.locator('.mode').waitFor()
  await shot('next')
  assert.deepEqual(await history(),['Qxe5','dxe5'])
  await recovery()
}

async function recovery(){
  await restart()
  await settings(.5)
  await attack()
  await page.waitForTimeout(850)
  await pause()
  await shot('pause')
  assert.equal((await state()).log.at(-1)[0],'stop')
  const initial=(await state()).camera
  await page.mouse.move(400,400)
  await page.mouse.down()
  await page.mouse.move(520,460,{steps:5})
  await page.mouse.up()
  await page.waitForTimeout(180)
  assert.notDeepEqual((await state()).camera,initial)
  await click('Tiếp tục')
  await settings(2,'Tắt âm')
  await wait(()=>test.stats().live===16)
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.getByText('Tiếp tục',{exact:true}).waitFor()
  const frozen=await page.evaluate(()=>test.frames.at(-1).chair)
  await page.waitForTimeout(250)
  assert.deepEqual(await page.evaluate(()=>test.frames.at(-1).chair),frozen)
  await shot('tab')
  await click('Bỏ qua')
  await checkEnd()
  await restart()
  await settings(1,'Máy quay điện ảnh')
  await attack()
  await page.waitForTimeout(1200)
  assert.deepEqual((await state()).camera,result.start.camera)
  await shot('no-camera')
  await restart()
  await settings(2,'Máy quay điện ảnh')
  await attack()
  await wait(()=>test.stats().live===16)
  await restart()
  await click('Đi tức thì')
  await attack()
  await checkEnd()
  await restart()
  await click('Đi tức thì')
  await settings(2)
  console.log('pause, tab, skip, restart')
  // Ensure the optional pointer plane has been uploaded before comparing
  // GPU counts. Mouse clicks may otherwise occur between two renders.
  await square('e5',true)
  await wait(()=>test.scene.getObjectByName('e5')?.visible)
  await page.mouse.move(20,20)
  // Drive R3F's clock through the installed renderer, without test hooks in the game.
  await page.evaluate(()=>{
    const clock=test.scene.__r3f.root.getState().clock
    clock.getDelta=()=>.12
  })
  result.cycles=[]
  for(let i=0;i<20;i++){
    await page.evaluate(()=>test.frames=[])
    await attack()
    await checkEnd()
    const frames=await page.evaluate(()=>test.frames)
    const hits=frames.filter((f,j)=>f.live && !frames[j-1]?.live)
    assert.equal(hits.length,1)
    assert.equal(hits[0].live,16)
    assert.equal(frames.at(-1).live,0)
    // R3F defers disposal of removed square markings to the idle queue.
    await page.evaluate(()=>new Promise(resolve=>requestIdleCallback(()=>resolve(),{timeout:500})))
    const memory=(await state()).memory
    result.cycles.push({frames:frames.length,memory})
    if(i>1)assert.deepEqual(memory,result.cycles[1].memory)
    await restart()
  }
  console.log('20 impacts')
  await page.goto(new URL('index.html',dir).href)
  await ready()
  await click('Đi tức thì')
  for(const [from,to] of [['e2','e4'],['g8','f6'],['d1','f3'],['b8','c6']]){
    await square(from)
    await square(to)
  }
  await click('Đi tức thì')
  await settings(2)
  await square('f3')
  await square('f6')
  await wait(()=>test.stats().live===16)
  await shot('white')
  await page.locator('.mode').waitFor()
  result.opening=await state()
  assert.deepEqual(await history(),['e4','Nf6','Qf3','Nc6','Qxf6'])
  assert.equal(result.opening.men.f6[0],'wq')
  assert.equal(Object.keys(result.opening.men).length,31)
  await square('g7')
  await square('f6')
  await page.locator('.mode').waitFor()
  assert.equal((await history()).at(-1),'gxf6')
  console.log('opening')
  await page.route('**/combat.js',r=>r.abort(),{times:1})
  await page.goto(trial)
  await ready()
  await attack()
  await checkEnd()
  await shot('missing')
  assert.match(await page.locator('.error').innerText(),/nước đi nhanh/)
  assert.equal(await page.evaluate(()=>test.frames.length),0)
  await page.addInitScript(()=>{
    let stored
    Object.defineProperty(window,'combat',{configurable:true,get:()=>stored,set:v=>{
      delete v.data['sound.f32']
      stored=v
    }})
  })
  await page.reload()
  await ready()
  await settings(2)
  await attack()
  await wait(()=>test.stats().live===16)
  assert.match(await page.locator('.error').innerText(),/âm thanh/)
  assert.equal((await state()).log.length,0)
  await checkEnd()
  console.log('missing assets')
}
