import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import validator from 'gltf-validator'
import { unpack } from '../scripts/glb.mjs'
import { workDir } from '../scripts/m33a-lock.mjs'
import { fileURLToPath } from 'node:url'

const [take,run,qa]=process.argv.slice(2)
for(const name of [run,qa])assert.match(name,/^[a-z][a-z0-9-]{0,30}$/)
const dir=new URL(run+'/',workDir(take))
const out=new URL(qa+'/',dir)
await mkdir(out)
const bytes=await readFile(new URL('blender/PAWN_ATK_01.glb',dir))
const {issues}=await validator.validateBytes(bytes)
assert.equal(issues.numErrors+issues.numWarnings,0)
const {doc,view}=unpack(bytes)
const [clip]=doc.animations
assert.equal(clip.name,'PAWN_ATK_01')
const motion=JSON.parse(await readFile(new URL('motion.json',dir)))
const {frames}=motion.takes.pawn
const {impact,land}=motion.clip
for(const take of Object.values(motion.takes)){
  assert.ok(Math.abs(take.frames[2*impact][1]-take.height)<1e-6)
  assert.ok(take.frames.slice(2*land).every(key=>key[1]===0))
  for(const [name,keys] of Object.entries(take.fragments)){
    const first=keys.findIndex(k=>Math.hypot(...k.slice(0,3).map((v,j)=>v-keys[0][j]))>.01)
    assert.equal(first,Math.floor(Number(name[5])*1.5)+1)
  }
}
assert.equal(clip.channels.length,2)
for(const {sampler,target} of clip.channels){
  const {input,output}=clip.samplers[sampler]
  const keys=view(doc.accessors[output].bufferView)
  const times=view(doc.accessors[input].bufferView)
  const rot=target.path==='rotation', n=rot?4:3
  assert.ok(rot || target.path==='translation')
  for(const [i,key] of frames.entries()){
    assert.ok(Math.abs(times.readFloatLE(i*4)-i/60)<1e-6)
    // q and -q encode the same rotation. Compare the whole quaternion with one sign.
    const actual=Array.from({length:n},(_,j)=>keys.readFloatLE((i*n+j)*4)*(rot?1:1000))
    const expected=rot?key.slice(3):key.slice(0,3)
    const match=sign=>actual.every((v,j)=>Math.abs(sign*v-expected[j])<.0001)
    assert.ok(match(1) || (rot && match(-1)))
  }
}
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('requestfailed',r=>errors.push(r.url()))
  const shot=async name=>page.screenshot({path:fileURLToPath(new URL(name+'.png',out))})
  const click=id=>page.locator(id).click()
  const seek=f=>page.locator('#time').evaluate((e,f)=>{e.value=f;e.dispatchEvent(new Event('input'))},f)
  await page.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype
    window.stats={calls:0,pawns:0}
    for(const method of ['drawElements','drawElementsInstanced']){
      const draw=proto[method]
      proto[method]=function(...args){
        stats.calls++
        if(args[1]===18000)stats.pawns+=args[4]??1
        return draw.apply(this,args)
      }
    }
  })
  const start=Date.now()
  await page.goto(new URL('index.html',dir).href)
  await page.waitForFunction(()=>document.querySelector('#error').hidden || document.querySelector('#error').textContent.startsWith('Không'))
  assert.deepEqual(errors,[])
  const results={chrome:browser.version(),loadMs:Date.now()-start,errors}
  await shot('start')
  for(const f of [18,23,26,31,38,41,impact-1,impact-.5,impact,impact+.5,impact+1,impact+2,46.5,47,48,land,50,52,55,57,62,84]){
    await seek(f)
    await shot('f'+f)
  }
  await click('#side')
  await click('#hit')
  await shot('red')
  for(const value of ['40','90']){
    await page.selectOption('#height',value)
    for(const f of [38,impact,47,land,53]){
      await seek(f)
      await shot(value+'-'+f)
    }
  }
  for(const mode of ['chips','pair','board']){
    await click('[data-mode='+mode+']')
    await shot(mode)
    if(mode==='chips'){await click('#side');await shot('ivory')}
    if(mode==='pair'){
      await click('#baseline');await shot('old');await click('#baseline')
      for(const [name,angle] of [['front',0],['left',90],['right',-90],['diagonal',35],['rear',180]]){
        await click('#angle')
        await page.evaluate(angle=>{
          const c=document.querySelector('canvas')
          const dx=(Math.atan(.23)-angle*Math.PI/180)*c.clientHeight/(2*Math.PI)
          c.setPointerCapture=()=>{}
          c.releasePointerCapture=()=>{}
          for(const [e,x] of [['pointerdown',600],['pointermove',600+dx],['pointerup',600+dx]])
            c.dispatchEvent(new PointerEvent(e,{bubbles:true,pointerId:1,clientX:x,clientY:300,pointerType:'mouse',button:0}))
        },angle)
        await shot(name)
      }
    }
  }
  results.board=await page.evaluate(async()=>{
    const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
    const gpu=gl.getExtension('WEBGL_debug_renderer_info')
    const frames=[]
    let last=0
    const send=(event,x)=>canvas.dispatchEvent(new PointerEvent(event,{pointerType:'mouse',
      bubbles:true,pointerId:1,button:0,clientX:x,clientY:300}))
    send('pointerdown',600)
    for(let i=0;i<102;i++){
      const now=await new Promise(requestAnimationFrame)
      if(i>11)frames.push(now-last)
      last=now
      stats.calls=stats.pawns=0
      send('pointermove',600+Math.sin(i*.1)*26)
    }
    send('pointerup',600)
    return {...stats,renderer:gpu?gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):null,
      count:frames.length,fps:1000*frames.length/frames.reduce((a,b)=>a+b),
      p95:frames.sort((a,b)=>a-b)[Math.ceil(.95*frames.length)-1]}
  })
  console.log(results.board)
  assert.equal(results.board.pawns,16)
  await click('[data-mode=attack]')
  await page.selectOption('#height','pawn')
  for(const rate of ['1','.25']){
    await page.selectOption('#speed',rate)
    await click('#play')
    const started=Date.now()
    await page.waitForFunction(()=>document.querySelector('#play').textContent==='Phát lại')
    results[rate]=Date.now()-started
    assert.equal(await page.locator('#time').inputValue(),'84')
  }
  await seek(47)
  await seek(0)
  await shot('reset')
  if(process.argv.includes('--video')){
    const folder=fileURLToPath(out)
    for(let i=0;i<frames.length;i++){
      const jpeg=await page.evaluate(f=>{
        const t=document.querySelector('#time')
        t.value=f
        t.dispatchEvent(new Event('input'))
        const source=document.querySelector('canvas')
        const canvas=document.createElement('canvas')
        const w=canvas.width=source.width,h=canvas.height=source.height
        const ctx=canvas.getContext('2d')
        const bg=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.52)
        bg.addColorStop(0,'#41554a')
        bg.addColorStop(1,'#091714')
        ctx.fillStyle=bg
        ctx.fillRect(0,0,w,h)
        ctx.drawImage(source,0,0)
        return canvas.toDataURL('image/jpeg',.94).split(',')[1]
      },i/2)
      await writeFile(new URL('frame'+i+'.jpg',out),Buffer.from(jpeg,'base64'))
    }
    execFileSync('ffmpeg',['-v','error','-n','-framerate','60','-i','frame%d.jpg','-filter_complex',
      '[0:v]pad=ceil(iw/2)*2:ceil(ih/2)*2,split[a][b];[a]setpts=PTS-STARTPTS[normal];[b]setpts=4*(PTS-STARTPTS)[slow];[normal][slow]concat=n=2:v=1:a=0,fps=60,format=yuv420p',
      '-crf','17','PAWN_ATK_01.mp4'],{cwd:folder})
  }
  await writeFile(new URL('result.json',out),JSON.stringify(results,null,2))
  console.log(results)
  assert.deepEqual(errors,[])
} finally {await browser.close()}
