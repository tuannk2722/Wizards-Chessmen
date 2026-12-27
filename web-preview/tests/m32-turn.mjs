import { chromium } from 'playwright-core'
import { Chess } from 'chess.js'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { workDir } from '../scripts/m31-lock.mjs'
import { encounter } from '../game/duel.ts'

const [take,run='turn'] = process.argv.slice(2)
const dir=workDir(take)
assert.match(run,/^turn[\w-]*$/)
const out=new URL(run+'/',dir)
await mkdir(out)
const viewport={width:1280,height:800}
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport,reducedMotion:'no-preference'})
const errors=[], cases=[]
const result={take,run,viewport,chrome:browser.version(),errors,cases}
const fixture='7B/8/8/R3B1k1/8/8/8/4K3 w - - 0 1'
const click=name=>page.getByRole('button',{name,exact:true}).click()
const yaw=(from,to)=>Math.atan2(to.charCodeAt(0)-from.charCodeAt(0),from[1]-to[1])
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const center=s=>[(s.charCodeAt(0)-100.5)*.07,0,(4.5-s[1])*.07]

async function square(s){
  const [x,y]=await page.evaluate(coords=>{
    const {scene,cam,gl}=window.trace
    const box=gl.domElement.getBoundingClientRect()
    const p=scene.position.clone().fromArray(coords).project(cam)
    return [box.x+(1+p.x)*box.width/2,box.y+(1-p.y)*box.height/2]
  },center(s))
  await page.mouse.click(x,y)
}

async function ready(){
  await page.waitForFunction(()=>window.trace?.scene?.getObjectByName('Board64')&&!document.querySelector('.loading'),
    null,{timeout:60000})
}

async function play(chess,step,measure=false){
  const {from,to,color,piece,san}=chess.move(step)
  await square(from)
  if(measure){
    assert.ok(chess.isCheck())
    const king=chess.board().flat().find(m=>m?.type==='k'&&m.color!==color).square
    const checkers=chess.attackers(king,color)
    const angles={[king]:yaw(king,checkers.includes(to)?to:checkers[0])}
    for(const s of checkers)angles[s===to?from:s]=yaw(s,king)
    await page.evaluate(setup=>{
      const t=window.trace
      const ids={},initial={}
      t.scene.traverse(o=>{
        const s=o.userData.square
        if(s===setup.from||s in setup.angles){
          ids[o.userData.id]=s
          initial[s]=o.rotation.y
        }
      })
      // Fix only the renderer's time step. Drive the actual UI, motion planner
      // and end-of-turn React update for every sample, including the camera flip.
      t.scene.__r3f.root.getState().clock.getDelta=()=>1/60
      t.record={...setup,ids,initial,frames:[],images:{}}
    },{from,to,angles,king,checkers,origin:center(from),center:center(to)})
  }
  await square(to)
  await page.locator('.mode').waitFor()
  await page.waitForFunction(({to,name,side})=>{
    const {scene,cam}=window.trace
    return Math.sign(cam.position.z)===side &&
      scene.getObjectsByProperty('name',name).some(o=>o.userData.square===to)
  },{to,name:color+piece,side:color==='w'?-1:1})
  assert.deepEqual(await page.locator('.moves b').evaluateAll(rows=>rows.map(b=>b.dataset.san)),chess.history())
  if(!measure)return
  const {images,...motion}=await page.evaluate(()=>{
    const t=window.trace,record=t.record
    delete t.record
    return record
  })
  for(const [phase,data] of Object.entries(images))
    await writeFile(new URL(step+'-'+phase+'.jpg',out),Buffer.from(data,'base64'))
  await page.screenshot({path:fileURLToPath(new URL(step+'-end.jpg',out))})
  const {frames,angles}=motion
  const arrived=frames.findIndex(f=>f.at)
  cases.push({san,arrived,...motion})
  assert.ok(arrived>0 && frames.at(-1).at && frames.at(-1).committed)
  if(frames.slice(arrived).some(f=>!f.at))errors.push(step+' left destination')
  for(const [s,expected] of Object.entries(angles)){
    const start=motion.initial[s]
    const turned=frames.findIndex(f=>Math.abs(delta(start,f.men[s].yaw))>1e-6)
    const last=frames.at(-1).men[s].yaw
    const changed=Math.abs(delta(start,expected))>1e-6
    const fixed=center(s===from?to:s)
    console.log(san,s,{arrived,turned,last,expected})
    if(turned>=0 && turned<arrived)errors.push(step+' '+s+' turned before arrival')
    if(turned===arrived)errors.push(step+' '+s+' missing centred frame before turn')
    if(changed && !frames.slice(arrived).some(f=>!f.committed &&
      Math.abs(delta(start,f.men[s].yaw))>1e-6 && Math.abs(delta(expected,f.men[s].yaw))>1e-6))
      errors.push(step+' '+s+' missing animated turn')
    if(turned>=0 && frames.slice(turned).some(f=>f.men[s].p.some((x,i)=>Math.abs(x-fixed[i])>1e-8)))
      errors.push(step+' '+s+' turned off centre')
    if(Math.abs(delta(last,expected))>1e-6)errors.push(step+' '+s+' wrong final heading')
    if(Math.abs(delta(frames.findLast(f=>!f.committed).men[s].yaw,last))>1e-6)
      errors.push(step+' '+s+' jumped at handoff')
  }
}

async function scenario(fen,setup,check,reply){
  const chess=new Chess(fen)
  if(setup.length){
    await click('Đi tức thì')
    for(const step of setup)await play(chess,step)
    await click('Đi tức thì')
  }
  await play(chess,check,true)
  await play(chess,reply)
  assert.ok(!chess.isCheck())
  const kings=await page.evaluate(()=>{
    const angles={}
    trace.scene.traverse(o=>{if(o.userData.square&&o.name[1]==='k')angles[o.name]=o.rotation.y})
    return angles
  })
  if(Math.abs(delta(kings.wk,Math.PI))>1e-6 || Math.abs(delta(kings.bk,0))>1e-6)
    errors.push(reply+' king did not reset')
  await click('Chơi lại')
  await click('Ván mới')
  await page.waitForFunction(()=>!document.querySelector('.moves b') && trace.cam.position.z>0)
}

try{
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
  await page.addInitScript(()=>{
    window.__THREE_DEVTOOLS__=new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:gl})=>{
      if(!gl.isWebGLRenderer)return
      const t=window.trace={gl}
      const render=gl.render
      gl.render=function(scene,cam){
        render.call(this,scene,cam)
        if(gl.getRenderTarget())return
        Object.assign(t,{scene,cam})
        if(!t.record)return
        const {from,to,origin,initial,center,ids,frames,images}=t.record
        const men={}
        scene.traverse(o=>{
          if(o.userData.id in ids && o.visible)
            men[ids[o.userData.id]]={square:o.userData.square,p:o.position.toArray(),yaw:o.rotation.y}
        })
        const at=men[from].p.every((a,i)=>Math.abs(a-center[i])<1e-8)
        const committed=men[from].square===to
        frames.push({at,committed,men})
        const distance=p=>Math.hypot(...p.map((v,i)=>v-center[i]))
        const phase=!at ? (distance(men[from].p)<.6*distance(origin)?'middle':'approach') :
          !images.center ? 'center' :
          Object.keys(men).some(id=>Math.abs(men[id].yaw-initial[id])>.2)?'turn':null
        if(phase && !images[phase])images[phase]=gl.domElement.toDataURL('image/jpeg',.93).split(',')[1]
      }
    })
  })
  await page.goto(new URL('index.html',dir).href)
  await ready()
  await scenario(undefined,['e4','f6'],'d1h5','g7g6')
  await scenario(undefined,['e4','e5','Nf3','Nc6','Nxe5','Nxe5','Nc3'],'e5d3','f1d3')
  // Substitute only the local test position in memory. No test API in the game.
  const source=await readFile(new URL('game.js',dir),'utf8')
  assert.equal(source.split(encounter).length,2)
  await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:source.replace(encounter,fixture)}))
  await page.goto(new URL('m32.html',dir).href)
  await ready()
  await scenario(fixture,[],'h8f6','g5g6')
  await scenario(fixture,[],'e5d4','g5g6')
  await scenario(fixture,[],'e5f6','g5g6')
  assert.deepEqual(errors,[])
} finally {
  await writeFile(new URL('result.json',out),JSON.stringify(result,null,2))
  await browser.close()
}
