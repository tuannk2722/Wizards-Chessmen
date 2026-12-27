import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {build} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import * as T from 'three'
import { checkQueenAttack } from './queen-m2.mjs'
import { DynamicFramingCamera } from '../study/framing.js'

// Isolated occlusion fixture. A crowded board must not force an axis crossing.
function checkHighView(side){
  const camera=new T.PerspectiveCamera(36,1.6,1,2000)
  camera.position.set(side*285,335,372)
  const pieces=[1,-1,1,-1].map((sign,i)=>{
    const piece=new T.Mesh(new T.BoxGeometry(50,97,50))
    piece.position.set(sign*60,48.5,i<2?145:25)
    piece.updateMatrixWorld()
    return piece
  })
  const {shot}=new DynamicFramingCamera(new T.Vector3(0,0,25),new T.Vector3(0,0,85),95/30,side,{
    camera,orbit:{target:new T.Vector3()},point:new T.Vector3(3,41,85),pieces
  })
  assert.ok(shot && shot.elevation>=50 && shot.elevation<=60 && shot.angle*side>0)
  return shot.elevation
}

const web=new URL('../',import.meta.url)
const input=process.argv[3] ?? 'm2'
assert.match(input,/^[a-zA-Z0-9_-]+$/)
const source=new URL('../artifacts/6e/'+input+'/',web)
// Keep the signed-off capture immutable. Each verification owns a fresh directory.
const take=process.argv[2] ?? 'combat-check'
assert.match(take,/^[a-zA-Z0-9_-]+$/)
const out=new URL('../'+take+'/',source)
await mkdir(out)
const report=JSON.parse(await readFile(new URL('audit.json',source)))
const {marker}=report
const contact=report.contact[marker]
const [x,y,z]=contact.insideMinMm.map((v,i)=>(v+contact.insideMaxMm[i])/2)
const edge=[contact.insideMaxMm[0],contact.insideMaxMm[2],-contact.insideMinMm[1]]
const motion=await readFile(new URL('motion.glb',source))
await checkQueenAttack(motion)
const bytes=motion.toString('base64')
const bundle=await build({root:fileURLToPath(web),configFile:false,publicDir:false,
  build:{write:false,lib:{entry:'study/combat.js',formats:['iife'],name:'Combat'}}})
await writeFile(new URL('combat.js',out),'window.clip6e='+JSON.stringify({marker,point:[x,z,-y],edge,bytes})+';\n'+bundle[0].output[0].code)
const html=new URL('index.html',out)
await writeFile(html,await readFile(new URL('study/combat.html',web)))
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1180,height:760}})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  await page.goto(html.href)
  await page.waitForFunction(()=>window.combat)
  const snap=name=>page.screenshot({path:fileURLToPath(new URL(name+'.jpg',out))})
  await snap('start')
  const results={high:[checkHighView(1),checkHighView(-1)]}
  const checkClean=state=>{
    assert.equal(state.audio+state.fx,0)
    assert.deepEqual(state.opacity,[1,1,1])
    assert.ok(state.shadow.every(Boolean) && state.visible.every(Boolean))
    assert.equal(state.playing,false)
  }
  for(const name of ['avoid','fade','block']){
    await page.selectOption('#layout',name)
    const state=await page.evaluate(()=>{
      const c=window.combat
      c.play()
      for(let i=0;i<95;i++)c.advance(1)
      const state=c.state()
      if(state.playing)c.play()
      return state
    })
    await snap(name)
    results[name]=state
    assert.equal(state.blocked,name==='block')
    assert.equal(state.impacts,1)
    assert.deepEqual(state.opacity,name==='fade'?[.21,1,1]:name==='block'?[0,1,1]:[1,1,1])
    assert.equal(state.shadow[0],name==='avoid')
    assert.equal(state.visible[0],name!=='block')
    if(name==='avoid')assert.equal(state.angle,65)
    if(name==='block'){
      for(const id of ['auto','reduce']){
        await page.click('#'+id)
        const during=await page.evaluate(()=>{
          combat.reset()
          combat.play()
          combat.advance(95)
          const state=combat.state()
          combat.reset()
          return state
        })
        assert.equal(during.impacts,1)
        assert.deepEqual(during.visible,[false,true,true])
        assert.deepEqual(during.shadow,during.visible)
        await page.click('#'+id)
      }
      for(const action of ['finish','reset','complete']){
        const result=await page.evaluate(action=>{
          const c=combat
          c.reset()
          c.play()
          c.advance(96)
          if(action==='complete') c.advance(18)
          else c[action]()
          return c.state()
        },action)
        checkClean(result)
        assert.equal(result.impacts,action==='reset'?0:1)
      }
      await snap('restored')
    }
    if(name==='fade'){
      await page.evaluate(()=>{combat.play();combat.advance(5);combat.play()})
      await snap('settle')
      const trajectory=await page.evaluate(()=>{
        const c=combat
        const samples=[]
        c.play()
        for(let i=0;i<160;i++){
          c.advance(.05)
          const m=c.chips[0]
          samples.push([m.position.x,m.position.y,m.visible])
        }
        c.play()
        return samples
      })
      assert.ok(trajectory.every(([,y,visible])=>visible && y>=1.6))
      const landing=trajectory.findIndex(([,y])=>y<2)
      assert.ok(landing>=0 && trajectory.slice(landing).some(([,y])=>y>3))
      assert.ok(trajectory.at(-1)[0]<trajectory[landing][0] && trajectory.at(-1)[1]===1.6)
      await snap('roll')
    }
  }
  await page.selectOption('#layout','fade')
  for(const f of [48,95,101]){
    const state=await page.evaluate(f=>{
      combat.play()
      combat.advance(25)
      combat.advance(f-25)
      combat.reset()
      return combat.state()
    },f)
    checkClean(state)
    assert.equal(state.frame+state.impacts,0)
  }
  for(const f of [47,95,102,114]){
    const [during,after,restored,initial]=await page.evaluate(f=>{
      const c=window.combat
      const view=()=>[...c.camera.position.toArray(),...c.orbit.target.toArray(),c.camera.zoom]
      const initial=view()
      c.play()
      c.advance(70)
      if(f<70){c.reset();c.play()}
      c.advance(f<70?f:f-70)
      const during=c.state()
      c.finish()
      const after=c.state()
      const restored=view()
      c.reset()
      return [during,after,restored,initial]
    },f)
    assert.equal(during.impacts,Number(f>=marker))
    assert.equal(after.impacts,during.impacts)
    assert.ok(restored.every((n,i)=>Math.abs(n-initial[i])<1e-7))
    checkClean(after)
    checkClean(await page.evaluate(()=>combat.state()))
  }
  await page.click('#play')
  await page.waitForFunction(()=>combat.state().frame>8)
  await page.click('#play')
  const frozen=await page.evaluate(()=>combat.state().frame)
  await page.waitForTimeout(150)
  assert.equal(await page.evaluate(()=>combat.state().frame),frozen)
  await page.mouse.move(450,350)
  await page.mouse.down()
  await page.mouse.move(510,330,{steps:4})
  await page.mouse.up()
  assert.ok(await page.evaluate(()=>combat.state().manual))
  await page.click('#skip')
  checkClean(await page.evaluate(()=>combat.state()))
  assert.ok(await page.evaluate(()=>combat.camera.position.distanceTo({x:285,y:335,z:372})<1e-6))
  await page.click('#reset')
  await page.uncheck('#sound')
  for(const id of ['reduce','auto']){
    await page.click('#'+id)
    const result=await page.evaluate(()=>{
      const c=combat
      const start=c.camera.position.clone()
      c.play();c.advance(96)
      const result=[start.distanceTo(c.camera.position),c.state()]
      c.reset()
      return result
    })
    assert.ok(result[0]<1e-7)
    assert.equal(result[1].audio,0)
    if(id==='reduce')assert.equal(result[1].fx,0)
    await page.click('#'+id)
  }
  await page.setViewportSize({width:390,height:844})
  await page.selectOption('#speed','2')
  await page.click('#play')
  await page.waitForFunction(()=>combat.state().frame>45)
  await snap('mobile')
  await page.waitForFunction(()=>combat.state().frame===114)
  const final=await page.evaluate(()=>combat.state())
  checkClean(final)
  assert.equal(final.impacts,1)
  assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',out),JSON.stringify({results,final},null,2))
  console.log(results,final)
}finally{await browser.close()}
