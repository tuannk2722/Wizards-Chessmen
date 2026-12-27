import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import validator from 'gltf-validator'
import { checkQueenAttack } from './queen-m2.mjs'
import { build } from 'vite'
import { chromium } from 'playwright-core'

const take = process.argv[2]
assert.match(take,/^[a-zA-Z0-9_-]+$/)
assert.ok(!['r8','r12'].includes(take.toLowerCase()),'Choose a fresh take for review')
const web = new URL('../',import.meta.url)
const dir = new URL('../artifacts/6e/'+take+'/',web)
const bytes = await readFile(new URL('motion.glb',dir))
await checkQueenAttack(bytes)
const { issues } = await validator.validateBytes(bytes)
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,4)))
const bundle = await build({
  root:fileURLToPath(web),configFile:false,publicDir:false,
  build:{ write:false,lib:{ entry:'study/attack.js',formats:['iife'],name:'Attack' } }
})
await writeFile(new URL('viewer.js',dir),'window.data6e="'+bytes.toString('base64')+'";\n'+bundle[0].output[0].code)
const report = JSON.parse(await readFile(new URL('audit.json',dir)))
const html = new URL('index.html',dir)
await writeFile(html,(await readFile(new URL('study/attack.html',web),'utf8')).replaceAll('IMPACT_FRAME', String(report.marker)))
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:960,height:960}})
  page.on('pageerror',console.error)
  await page.goto(html.href)
  await page.waitForFunction(()=>window.take6e)
  for (const rate of ['1','.25','-.25','-1']) {
    await page.selectOption('#marks','89')
    await page.selectOption('#rate',rate)
    await page.click('#play')
    await page.waitForTimeout(420)
    const f = Number(await page.inputValue('#time'))
    assert.ok((f-89)*Number(rate)>0)
    await page.click('#play')
  }
  await page.addStyleTag({content:'header,footer{display:none}'})
  const out = new URL('chrome/',dir)
  const checks = await page.evaluate(()=>{
    const {root,draw,end}=window.take6e
    const frames = Array.from(document.querySelector('#marks').options,o=>Number(o.value))
    const stance = new Map()
    let drift=0,driftAt=0, maxStep=0, previous
    for (let i=0;i<=end*4;i++) {
      const f=i/4
      draw(f)
      const feet=['Foot_L','Foot_R'].map(n=>root.getObjectByName(n).matrixWorld.clone())
      const hand=['Hand_L','Hand_R','Head'].map(n=>{
        const obj=root.getObjectByName(n)
        return obj.getWorldQuaternion(obj.quaternion.clone())
      })
      if (previous) maxStep=Math.max(maxStep,...hand.map((q,j)=>q.angleTo(previous[j])*180/Math.PI))
      previous=hand
      if (f<28) continue
      for(const [j,m] of feet.entries()) {
        // Mirror the two broad changes of support, with one grounded shoe at a time.
        const ranges = j===0 ? [[33,38],[43,48],[84,90],[96,102]]
                             : [[38,43],[48,53],[78,84],[90,96]]
        if (ranges.some(([a,b])=>a<f && f<b)) continue
        const key=j+'-'+ranges.filter(([,b])=>b<=f).length
        const p=m.elements.slice(12,15)
        if (!stance.has(key)) stance.set(key,p)
        const ref=stance.get(key)
        const distance=1000*Math.hypot(...p.map((x,k)=>x-ref[k]))
        if (distance>drift) { drift=distance; driftAt=f }
      }
    }
    const chair=root.getObjectByName('ThroneRoot')
    const local=s=>chair.worldToLocal(root.getObjectByName('Hand_'+s).getWorldPosition(chair.position.clone()))
    draw(54)
    const start=['L','R'].map(local)
    const rotation = s => {
      const hand=root.getObjectByName('Hand_'+s)
      return chair.getWorldQuaternion(chair.quaternion.clone()).invert()
        .multiply(hand.getWorldQuaternion(hand.quaternion.clone()))
    }
    const grip=['L','R'].map(rotation)
    let travel=0,at=0,turn=0, bend=0, handBend=0
    for(let i=54*4;i<=end*4;i++) {
      draw(i/4)
      const err=Math.max(...['L','R'].map((s,j)=>1000*local(s).distanceTo(start[j])))
      turn=Math.max(turn,...['L','R'].map((s,j)=>rotation(s).angleTo(grip[j])*180/Math.PI))
      if(err>travel) { travel=err;at=i/4 }
      if (i>=95*4) for (const s of ['L','R']) {
        const pos=n=>root.getObjectByName(n+'_'+s).getWorldPosition(chair.position.clone())
        const fore=pos('Hand').sub(pos('Forearm'))
        const hand=root.getObjectByName('Hand_'+s)
        const axis=fore.clone().set(0,1,0).applyQuaternion(hand.getWorldQuaternion(hand.quaternion.clone()))
        handBend=Math.max(handBend,fore.angleTo(axis)*180/Math.PI)
        const palm=pos('Middle_01').sub(pos('Hand'))
        bend=Math.max(bend,fore.angleTo(palm)*180/Math.PI)
      }
    }
    return {end,travel,at,turn,bend,handBend,frames,drift,driftAt,maxStep}
  })
  console.log(checks)
  assert.equal(checks.end,114)
  assert.deepEqual(checks.frames,[0,...report.frames])
  assert.ok(checks.drift < .1 && checks.maxStep < 12)
  assert.ok(checks.travel < .5 && checks.turn < 2)
  assert.ok(Math.abs(checks.travel-report.wristTravelMm)<.25)
  assert.ok(Math.abs(checks.turn-report.wristTurnDeg)<1 && checks.handBend < 30)
  await mkdir(out)
  await writeFile(new URL('check.json',out),JSON.stringify(checks))
  for(const view of ['diag','reverse','side','left','front','back','top','hands','wristL','wristR','film','feet']) {
    const frames=['diag','reverse'].includes(view) ? Array.from({length:115},(_,i)=>i) :
      [0,19,24,28,32,36,42,46,50,51,52,54,61,66,72,79,86,89,91,93,94,95,96,97,99,105,110,114]
    for (const f of frames) {
      const data = await page.evaluate(([f,v])=>{
        window.take6e.draw(f,v)
        return document.querySelector('canvas').toDataURL('image/jpeg',.965).split(',')[1]
      },[f,view])
      await writeFile(new URL(view+String(f).padStart(3,'0')+'.jpg',out),Buffer.from(data,'base64'))
    }
    console.log(view)
  }
} finally { await browser.close() }
