import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import validator from 'gltf-validator'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { hash, unpack } from '../scripts/glb.mjs'
import { checkMountedMotion } from '../scripts/knight-samples.mjs'
import approved from '../../assets/characters/knight/scale.json' with {type:'json'}
import bishopLock from '../../assets/characters/bishop/scale.json' with {type:'json'}
import rookLock from '../../assets/characters/rook/scale.json' with {type:'json'}

const take=process.argv[2]
assert.match(take,/^[a-z][a-z0-9-]{0,30}$/)
assert.ok(![approved.take,bishopLock.take,rookLock.take].includes(take))
const dir=new URL('../../artifacts/scale-review/'+take+'/',import.meta.url)
const qa=new URL('chrome/',dir)
const read=name=>readFile(new URL(name,dir))
const meta=JSON.parse(await read('preview.json'))
const model=await read('knight.glb')
assert.equal(hash(model),meta.glbSha256)
const {issues}=await validator.validateBytes(model)
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,5)))
const {doc}=unpack(model)
assert.equal(doc.skins[0].joints.length,42)
assert.equal(doc.images.length,3)
assert.deepEqual(doc.materials.map(m=>m.name),['Ivory','Crimson'])
assert.deepEqual(doc.animations.map(a=>a.name),Object.keys(meta.clips))
const loader=new GLTFLoader().register(()=>({name:'SkinOnly',loadTexture:()=>Promise.resolve(null)}))
// Re-register the ten landmarks in the new bind pose (Blender mm).
// Old palm landmarks no longer follow the hands after the change in reach.
assert.equal(meta.reviewScale,1.10)
const targets=[
  [-1.4,-3.2,44.3],[-1.4,5.8,48],[-18.3,-6.1,51],[11.8,-11.3,60],
  [17,-9.3,26.8],[17,-9.1,32.8],[10,-5,44],
  [-20,-9.3,26.8],[-20,-9.1,32.8],[-12,-5,44]
].map(point=>point.map((mm,i)=>mm*meta.reviewScale+meta.bindOffsetMm[i]))
const motion=checkMountedMotion(await loader.parseAsync(model.buffer.slice(model.byteOffset,model.byteOffset+model.length),''),meta,targets)
const rest=motion.K01_Paw_Ground.floor
for(const soles of [rest[0],rest.at(-1)]) {
  assert.ok(soles.every(z=>Math.abs(z)<.001),'All four hooves must rest on the board')
}
// Check the actual 30 Hz keys separately from the interpolated rotations
// between them. Use the mounted-motion contact band for the half frames.
assert.ok(rest.every((row,i)=>row.slice(1).every(z=>Math.abs(z)<(i%2 ? .015 : .001))),
  'Three planted feet during pawing')
await mkdir(qa)
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,200))})
  const ready=()=>page.waitForSelector('body[data-ready=true]')
  await page.goto(new URL('index.html',dir).href)
  await ready()
  const choose=(id,value)=>page.selectOption('#'+id,value)
  const slide=(id,value)=>page.locator('#'+id).evaluate((el,v)=>{
    el.value=v
    el.dispatchEvent(new Event('input'))
  },String(value))
  const shot=async(name,full=false)=>{
    const path=fileURLToPath(new URL(name+'.jpg',qa))
    await (full?page:page.locator('#stage')).screenshot({path,type:'jpeg',quality:91})
  }
  const data=await page.evaluate(()=>({metrics:window.review.metrics,areas:window.review.areas}))
  const {width,depth,height,radius}=data.metrics.after.n
  if(hash(model)===approved.sha256['knight.glb']) {
    assert.equal(await page.inputValue('#scale-n'),'100')
    assert.ok((await page.textContent('#version option[value=after]')).includes(approved.take))
    const locked=[approved.widthMm,approved.depthMm,approved.heightMm,approved.radiusMm]
    assert.ok([width,depth,height,radius].every((v,i)=>Math.abs(v-locked[i])<.001))
  }
  const measured=meta.candidate
  for(const [i,n] of [width,depth,height,radius].entries())
    assert.ok(Math.abs(n-[...measured.size,measured.radius][i])<.001)
  assert.ok(radius<35)
  assert.ok(data.areas.after.n[0]>data.areas.before.n[0])
  await shot('room',true)
  await choose('version','after')
  for (const mode of ['army','start','middle','crowd']) {
    await choose('mode',mode)
    await shot(mode)
    if(mode==='crowd') for(const a of ['48','30','89.99']) {
      await choose('view',a)
      assert.equal(await page.evaluate(()=>window.review.camera.type),
        a==='89.99'?'OrthographicCamera':'PerspectiveCamera')
      await shot(mode+a)
    }
  }
  await choose('side','b')
  await shot('crimson')
  await choose('mode','pair')
  await choose('a','n')
  for (const t of ['p','q','k']) {
    await choose('b',t)
    await shot('pair-'+t)
  }
  await choose('side','w')
  await choose('version','split')
  await choose('mode','knight')
  await slide('scale-n',130)
  assert.match(await page.textContent('#alert'),/Mã/)
  await page.click('#reset')
  assert.equal(await page.textContent('#alert'),'')
  await page.uncheck('#guides')
  await choose('view','63')
  await page.check('#mono')
  await shot('silhouette')
  await page.uncheck('#mono')
  for(const view of ['front','right','back','left','oblique','63','under','feet','rider','grip','saddle']) {
    await choose('view',view)
    await shot(view)
  }
  const boxes=page.locator('#layers input:visible')
  assert.equal(await boxes.count(),12)
  for (const [view,keep] of [
    ['oblique',['knight_riderfigure']],['under',['knight_riderfigure','knight_riderfabric']],
    ['right',['horse']],['feet',['knight_riderfigure','frameL','frameR','strapL','strapR']],
    ['grip',['knight_riderfigure','knight_ridersleeveR','knight_spear']],
    ['rider',['knight_riderfigure','knight_ridersleeveL','knight_shield']]
  ]) {
    await choose('view',view)
    for (const box of await boxes.all()) await box.setChecked(keep.includes(await box.inputValue()))
    await shot('layers-'+view)
  }
  await page.click('#showAll')
  await choose('view','right')
  for (const ms of [0,90,160,190,270,360,450,530,570,620,720]) {
    await slide('time',ms)
    await shot('ms-'+ms)
  }
  await page.click('#rest')
  const samples={}
  for(const speed of ['1','-1','.25','-.25']) {
    await choose('speed',speed)
    await page.evaluate(()=>{
      const times=window.times=[]
      function observe(){
        times.push(+document.querySelector('#time').value)
        if (document.querySelector('#play').textContent==='Dừng') requestAnimationFrame(observe)
      }
      document.querySelector('#play').click()
      requestAnimationFrame(observe)
    })
    await page.waitForFunction(()=>document.querySelector('#play').textContent==='Phát')
    const frames=samples[speed]=await page.evaluate(()=>window.times)
    assert.ok(frames.some(f=>f>0&&f<720))
    assert.equal(+await page.inputValue('#time'),+speed>0?720:0)
  }
  const quaternion=()=>page.evaluate(()=>window.review.camera.quaternion.toArray())
  const initial=await quaternion()
  await page.mouse.move(200,300)
  await page.mouse.down()
  await page.mouse.move(490,360,{steps:8})
  await page.mouse.up()
  assert.notDeepEqual(await quaternion(),initial)
  await page.click('#home')
  await page.setViewportSize({width:390,height:844})
  await shot('narrow',true)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.reload()
  await ready()
  assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',qa),JSON.stringify({chrome:browser.version(),issues,motion,data,samples,errors},null,2))
  console.log('OK',browser.version(),Object.values(samples).map(a=>a.length))
} finally {
  await browser.close()
}
