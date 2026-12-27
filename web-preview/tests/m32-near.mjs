import { chromium } from 'playwright-core'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { workDir } from '../scripts/m31-lock.mjs'
import { closestContact, encounter } from '../game/duel.ts'
import { center } from '../game/marks.ts'

const [take,run='near']=process.argv.slice(2)
const dir=workDir(take)
assert.match(run,/^near[\w-]*$/)
const out=new URL(run+'/',dir)
const {combat}=JSON.parse(await readFile(new URL('manifest.json',dir)))
assert.ok(combat.near || run==='near-before','Missing adjacent contact data')
const source=await readFile(new URL('game.js',dir),'utf8')
assert.equal(source.split(encounter).length,2)
await mkdir(out)
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'})
const errors=[],cases=[]
const result={take,chrome:browser.version(),errors,cases}
const delta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const position=s=>center(s).toArray()
let fen

async function square(s){
  const [x,y]=await page.evaluate(coords=>{
    const {scene,cam,gl}=window.check
    const r=gl.domElement.getBoundingClientRect()
    const p=scene.position.clone().fromArray(coords).project(cam)
    return [r.x+(1+p.x)*r.width/2,r.y+(1-p.y)*r.height/2]
  },position(s))
  await page.mouse.click(x,y)
}

async function trace(from,kind){
  const near=kind!=='far'
  const folder=new URL(kind+'/',out)
  await mkdir(folder)
  fen=({e6:'6k1/8/4q3',d6:'6k1/8/3q4',b8:'1q4k1/8/8'})[from]+'/3pN2K/3PP3/8/8/8 b - - 0 1'
  await page.goto(new URL('m32.html',dir).href)
  await page.waitForFunction(()=>window.check?.scene?.getObjectByName('Board64')&&!document.querySelector('.loading'),null,{timeout:60000})
  await square(from)
  await page.evaluate(({from,record})=>{
    const t=check
    t.from=from
    t.capture=record
    t.scene.__r3f.root.getState().clock.getDelta=()=>1/30
  },{from,record:near && !!combat.near})
  await square('e5')
  await page.waitForFunction(()=>check.frames.length && !check.scene.getObjectByName('Queen × Knight') && document.querySelector('.mode'),null,{timeout:90000})
  await page.evaluate(()=>Promise.all(check.pending))
  assert.equal(await page.locator('.moves b').getAttribute('data-san'),'Qxe5+')
  const {frames,audio,end}=await page.evaluate(()=>{
    const {frames,audio,scene}=check
    return {frames,audio,end:['e5','h5'].map(s=>scene.getObjectByProperty('name',s==='e5'?'bq':'wk').rotation.y)}
  })
  const start=center(from),goal=center('e5')
  const attack=Math.atan2(goal.x-start.x,goal.z-start.z)
  const impact=frames.findIndex(f=>f.live)
  const arrived=frames.findIndex(f=>goal.distanceTo(center('e5').fromArray(f.foot))<1e-8)
  const turn=frames.findIndex((f,i)=>i>impact && delta(f.yaw,attack)>1e-6)
  const king=frames.findIndex(f=>delta(f.king,Math.PI)>1e-6)
  const displacement=frames.slice(0,impact).map(f=>start.distanceTo(center(from).fromArray(f.foot))*1000)
  const seatDrift=Math.max(...frames.slice(0,Math.floor(impact*.42)).map(f=>start.distanceTo(center(from).fromArray(f.seat))*1000))
  const maxAdvance=Math.max(...displacement)
  const stats={kind,from,impact,arrived,turn,king,seatDrift,maxAdvance,offset:audio[0]?.offset,end}
  console.log(stats)
  cases.push({...stats,audio,frames})
  assert.equal(frames.filter((f,i)=>f.live && !frames[i-1]?.live).length,1)
  assert.equal(frames[impact].live,16)
  assert.ok(arrived>impact)
  if(!combat.near)return // Historical r4 measurements only.
  assert.ok(turn>arrived && king>arrived)
  assert.ok([end[0],frames.at(-1).yaw].every(y=>delta(y,Math.PI/2)<1e-6))
  assert.ok([end[1],frames.at(-1).king].every(y=>delta(y,-Math.PI/2)<1e-6))
  if(near){
    const contact=closestContact(combat.options[kind],Math.PI-attack)
    assert.ok(seatDrift<.001 && maxAdvance<.001)
    assert.ok(audio.length && audio.every(a=>a.offset>3.4))
    assert.equal(impact,Math.ceil(contact.impactFrame-12))
    assert.ok(frames[17].height-frames[0].height>12)
    // Align the original PCM with the same offset as the in-game clock.
    const raw=await readFile(new URL('combat.js',dir),'utf8')
    const pcm=Buffer.from(JSON.parse(raw.slice('window.combat='.length,-1)).data['sound.f32'],'base64')
    const skip=Math.round((12+combat.delay+combat.contact.impactFrame-contact.impactFrame)*1600)
    const sound=pcm.subarray(skip*8)
    sound.fill(0,0,(combat.audio.impactStart-skip)*8)
    execFileSync('ffmpeg',['-v','error','-framerate','30','-i','%03d.jpg','-f','f32le','-ar','48000',
      '-ac','2','-i','pipe:0','-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p','-c:a','aac',
      '-movflags','+faststart','../'+kind+'.mp4'],{cwd:fileURLToPath(folder),input:sound})
  }else assert.ok(audio[0].offset<1 && maxAdvance>200)
}

try{
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
  await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:source.replace(encounter,fen)}))
  await page.exposeFunction('saveNear',(from,i,data)=>writeFile(new URL(
    ({e6:'straight',d6:'diagonal',b8:'far'})[from]+'/'+String(i).padStart(3,'0')+'.jpg',out),Buffer.from(data,'base64')))
  await page.addInitScript(()=>{
    const audio=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(when,offset,...rest){
      audio.push({when,offset,frame:window.check.frames.length})
      return start.call(this,when,offset,...rest)
    }
    window.__THREE_DEVTOOLS__=new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:gl})=>{
      if(!gl.isWebGLRenderer)return
      const t=window.check={gl,frames:[],audio,pending:[]}
      const render=gl.render
      gl.render=function(scene,cam){
        render.call(this,scene,cam)
        if(gl.getRenderTarget())return
        Object.assign(t,{scene,cam})
        const stage=scene.getObjectByName('Queen × Knight')
        if(!stage)return
        const yaw=stage.rotation.y+stage.children[0].rotation.y
        const king=scene.getObjectByName('wk').rotation.y
        const live=stage.getObjectByName('Shards').children.length
        const v=()=>scene.position.clone()
        const height=stage.getObjectByName('Head').getWorldPosition(v()).y*1000
        const foot=scene.getObjectsByProperty('isMesh',true).find(o=>o.userData.at===t.from).position.clone().setY(0)
        const offset=scene.getObjectByName('bq').children[0].position.clone().applyAxisAngle(v().set(0,1,0),yaw)
        const seat=stage.getObjectByName('ThroneMesh').getWorldPosition(v()).sub(offset)
        const i=t.frames.length
        if(t.capture||[0,3,7,12,17,35,60,80,120,185,210,235,245].includes(i)||live&&!t.frames.at(-1)?.live)
          t.pending.push(saveNear(t.from,i,gl.domElement.toDataURL('image/jpeg',.95).split(',')[1]))
        t.frames.push({yaw,king,live,height,foot:foot.toArray(),seat:seat.toArray()})
      }
    })
  })
  await trace('e6','straight')
  await trace('d6','diagonal')
  await trace('b8','far')
  assert.deepEqual(errors,[])
} finally {
  await writeFile(new URL('result.json',out),JSON.stringify(result,null,2))
  await browser.close()
}
