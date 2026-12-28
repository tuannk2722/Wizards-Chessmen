import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { presets } from '../game/view.ts'
import { cell } from '../game/dimensions.ts'
import { hash } from '../scripts/glb.mjs'
import lock from '../../assets/m33cd.json' with {type:'json'}
import approved from '../../assets/scale.json' with {type:'json'}

const take = process.argv[2]
assert.match(take,/^[a-z][a-z0-9-]{0,30}$/)
const dir = new URL('../../artifacts/scale-review/'+take+'/',import.meta.url)
const read = name=>readFile(new URL(name,dir))
const source = JSON.parse(await read('metrics/result.json'))
assert.equal(source.take,take)
assert.equal(hash(await read('models.js')),lock.sha256['models.js'])
const blender = JSON.parse(await read('blender-balance/body.json'))
const qa = new URL('balance/',dir)
await mkdir(qa)
const browser = await chromium.launch({channel:'chrome'})
const errors = []
const report = {take,chrome:browser.version(),errors}
const scales = Object.fromEntries(Object.entries(approved.percent).map(([type,pct])=>[type,pct/100]))
const save = (name,data)=>writeFile(new URL(name+'.json',qa),JSON.stringify(data,(_,v)=>
  typeof v==='number'?+v.toFixed(6):v,2))

// Measure the actual rendered rigs relative to the original square, including
// morphs and skinning. No recentering, no inferred shift from the root alone.
function sweep(scales) {
  const time = document.querySelector('#time')
  const groups = window.review.studios.after.pieces.children
  const track = []
  for (let f=0;f<=196;f+=.5) {
    time.value=String(f)
    time.dispatchEvent(new Event('input'))
    const row={f}
    for (const [i,type] of ['q','k'].entries()) {
      const group=groups[i], figure=group.children[0]
      if (group.rotation.y || group.scale.toArray().some(s=>s!==scales[type])) throw Error('Sai tỷ lệ hoặc hệ trục')
      const p=group.position.clone()
      group.updateMatrixWorld(true)
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity,r=0
      function measure(mesh) {
        if (!mesh.isMesh) return
        for (let j=0;j<mesh.geometry.attributes.position.count;j++) {
          mesh.getVertexPosition(j,p).applyMatrix4(mesh.matrixWorld).sub(group.position).multiplyScalar(1000)
          x=Math.min(x,p.x); y=Math.min(y,p.y); z=Math.min(z,p.z)
          X=Math.max(X,p.x); Y=Math.max(Y,p.y); Z=Math.max(Z,p.z)
          r=Math.max(r,p.x*p.x+p.z*p.z)
        }
      }
      figure.children[0].traverse(measure)
      const body=[X-x,Z-z,Y-y]
      const chair=figure.children[1]
      measure(chair)
      row[type]={body,min:[x,y,z],max:[X,Y,Z],radius:Math.sqrt(r),chair:chair.matrixWorld.toArray()}
    }
    track.push(row)
  }
  return track
}

// Project conservative full-cycle boxes. Each axis gap is a lower bound,
// valid even if neighbouring kings and queens rise at different times.
function checkBoard({boxes,scales}) {
  const {camera,studios}=window.review
  const groups=studios.after.pieces.children
  let edge=0, gap=Infinity, closest
  const world=groups.map(g=>{
    const type=g.children[0].name.slice(1)
    const box=boxes[type]
    if (!box || g.scale.toArray().some(s=>s!==scales[type])) throw Error('Sai tỷ lệ '+type)
    const p=g.position.clone(), min=[Infinity,Infinity],max=[-Infinity,-Infinity]
    for (const a of [box.min,box.max]) for (const b of [box.min,box.max]) for (const c of [box.min,box.max]) {
      p.set(a[0],b[1],c[2]).multiplyScalar(.001).applyMatrix4(g.matrixWorld)
      for (const [i,v] of [p.x,p.z].entries()) {
        min[i]=Math.min(min[i],v*1000)
        max[i]=Math.max(max[i],v*1000)
      }
      p.project(camera)
      edge=Math.max(edge,Math.abs(p.x),Math.abs(p.y))
    }
    return {min,max,type}
  })
  for (let i=0;i<world.length;i++) for (const a of world.slice(i+1)) {
    const b=world[i]
    const d=Math.max(...[0,1].map(j=>Math.max(a.min[j]-b.max[j],b.min[j]-a.max[j])))
    if (d<gap) {gap=d;closest=[a.type,b.type]}
  }
  return {count:world.length,pawns:world.filter(m=>m.type==='p').length,edge,gap,closest}
}

// On the far side the pawn rank is in front of the other eight pieces. Measure
// the intersection of their two projected masks with the actual game camera.
function overlap(side) {
  const {camera,renderer,studios}=window.review
  const {scene,board,pieces,shadows,guides}=studios.after
  const gl=renderer.getContext()
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  const pixels=new Uint8Array(w*h*4)
  const hidden=[board,shadows,guides].filter(g=>g.visible)
  hidden.forEach(g=>g.visible=false)
  function mask(pawns) {
    for (const group of pieces.children) {
      const name=group.children[0].name
      group.visible=name[0]!==side && (pawns===null || (name[1]==='p')===pawns)
    }
    renderer.render(scene,camera)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    let n=0
    for (let i=3;i<pixels.length;i+=4) n+=pixels[i]/255
    return n
  }
  const pawns=mask(true), rank=mask(false), both=mask(null)
  hidden.forEach(g=>g.visible=true)
  pieces.children.forEach(g=>g.visible=true)
  renderer.render(scene,camera)
  if (!(rank>0 && pawns>0 && both>w*h*.001 && both<w*h*.5)) throw Error('Sai mặt nạ')
  return 100*(pawns+rank-both)/rank
}

try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if (m.type()==='error') errors.push(m.text().slice(0,150))})
  const choose=(name,value)=>page.selectOption('#'+name,String(value))
  const click=name=>page.click('#'+name)
  const ready=()=>page.waitForSelector('body[data-ready=true]',{timeout:60000})
  const shot=async(name,full=false)=>{
    await (full?page:page.locator('#stage')).screenshot({path:fileURLToPath(new URL(name+'.jpg',qa)),quality:92,type:'jpeg'})
  }
  await page.goto(new URL('index.html',dir).href)
  await ready()
  const current = ()=>page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#scales input')].map(el=>[el.id.at(-1),+el.value])))
  assert.deepEqual(await current(),approved.percent)
  await shot('room',true)
  await page.locator('#experiment').screenshot({path:fileURLToPath(new URL('scale.png',qa))})
  await page.locator('#scale-q').evaluate(el=>{el.value='100';el.dispatchEvent(new Event('input'))})
  assert.equal(await page.textContent('#version option[value=after]'),'Tùy chỉnh')
  await click('reset')
  assert.deepEqual(await current(),approved.percent)
  assert.equal(await page.textContent('#version option[value=after]'),'Chuẩn E')
  await choose('mode','knight')
  for (const side of ['w','b']) {
    await choose('side',side)
    const samples=await page.evaluate(()=>{
      const time=document.querySelector('#time')
      const group=window.review.studios.after.pieces.children[0]
      return [0,.5,1].map(f=>{
        time.value=String(f*Number(time.max))
        time.dispatchEvent(new Event('input'))
        return group.scale.toArray()
      })
    })
    assert.ok(samples.flat().every(s=>s===scales.n))
  }
  await choose('side','w')
  await choose('mode','pair')
  await choose('view','front')
  await page.uncheck('#guides')
  const track=await page.evaluate(sweep,scales)
  await save('sweep',track)
  const boxes=Object.fromEntries([...('pnbrqk')].map(t=>{
    const {min,max}=source.pieces[t==='n'?'candidate':t]
    return [t,{min,max}]
  }))
  report.royal={}
  for (const [type,name] of [['q','queen'],['k','king']]) {
    const all=track.map(row=>row[type])
    const s=scales[type]
    const errors=all.filter((_,i)=>i%2===0).flatMap((row,i)=>row.body.map((d,j)=>Math.abs(d-blender[name][i][j]*s)))
    const delta=Math.max(...errors)
    const max=key=>Math.max(...all.map(key))
    const min=key=>Math.min(...all.map(key))
    const box={min:[0,1,2].map(j=>min(a=>a.min[j])),max:[0,1,2].map(j=>max(a=>a.max[j]))}
    const peak=max(a=>a.radius)
    report.royal[type]={delta,box,peak,stand:all[184],frameRadius:all.findIndex(a=>a.radius===peak)/2,
      frameFront:all.findIndex(a=>a.max[2]===box.max[2])/2}
    console.log(type,report.royal[type])
    for (const a of all) assert.deepEqual(a.chair,all[0].chair)
    for (const endpoint of [all[0],all.at(-1)]) {
      for (const key of ['min','max']) endpoint[key].forEach((v,j)=>assert.ok(Math.abs(v-boxes[type][key][j]*s)<.001))
    }
    assert.ok(delta<.01,name+' Blender '+delta)
    // checkBoard applies each group's world transform, which already includes s.
    boxes[type]={min:box.min.map(v=>v/s),max:box.max.map(v=>v/s)}
  }
  await choose('mode','line')
  await choose('view','front')
  await choose('side','w')
  await click('rest')
  Object.assign(report,{scales,rest:{},boards:[]})
  for (const type of ['q','k']) {
    const stand=report.royal[type].stand
    const mm=value=>value.toLocaleString('vi-VN',{maximumFractionDigits:2})
    assert.ok((await page.textContent('#reach')).includes(mm(stand.max[2])))
    assert.ok((await page.textContent('#heights')).includes(mm(stand.body[2])))
  }
  for (const [type,s] of Object.entries(scales)) {
    const data=source.pieces[type==='n'?'candidate':type]
    const margin=cell*500-data.radius*s
    assert.ok(margin>0 && data.maxTeamDelta===0)
    const scaled=a=>a.map(v=>v*s)
    const area=Object.fromEntries(Object.entries(data.percentPawn).map(([a,v])=>[a,v*(s/scales.p)**2]))
    report.rest[type]={xyz:scaled(data.xyz),margin,area,support:scaled(data.supportXZ),body:scaled(data.bodyXZ)}
  }
  for (const state of ['rest','stand']) {
    await click(state)
    for (const view of ['front','63','back','89.99']) {
      await choose('view',view)
      await shot(state+'-'+view)
    }
  }
  for (const mode of ['start','middle','crowd']) {
    await choose('mode',mode)
    for (const side of ['w','b']) {
      await choose('side',side)
      for (const {elevation} of presets) {
        await choose('view',elevation)
        const data=await page.evaluate(checkBoard,{boxes,scales})
        if (mode==='start') {
          assert.equal(data.pawns,16)
          assert.equal(data.count,32)
        }
        for (const state of ['rest','stand']) {
          await click(state)
          if (mode==='start') data[state]=await page.evaluate(overlap,side)
          await shot([mode,side,elevation,state].join('-'))
        }
        report.boards.push({mode,side,elevation,...data})
      }
    }
  }
  console.log('E',Math.min(...report.boards.map(b=>b.gap)),Math.max(...report.boards.map(b=>b.edge)))
  await save('result',report)
  await choose('mode','pair')
  await choose('version','split')
  await page.check('#guides')
  for (const view of ['front','left','right','oblique','back','63']) {
    await choose('view',view)
    for (const f of [0,55,92,132,196]) {
      await page.locator('#time').evaluate((el,f)=>{el.value=f;el.dispatchEvent(new Event('input'))},f)
      await shot('pair-'+view+'-'+f)
    }
  }
  await choose('version','after')
  await choose('view','oblique')
  await click('stand')
  for (const type of ['k','q','qk']) {
    await choose('actors',type)
    await shot('actors-'+type)
  }
  await page.uncheck('#chairs')
  await page.check('#mono')
  await shot('body')
  await page.uncheck('#mono')
  await page.check('#chairs')
  for (const speed of ['1','-1','.25','-.25']) {
    await choose('speed',speed)
    await page.locator('#time').evaluate((el,f)=>{el.value=f;el.dispatchEvent(new Event('input'))},+speed>0?0:196)
    await click('play')
    await page.waitForFunction(()=>+document.querySelector('#time').value>12 && +document.querySelector('#time').value<80)
    await shot('play-'+speed)
    await page.waitForFunction(()=>document.querySelector('#play').textContent==='Phát',{timeout:45000})
    assert.equal(+await page.inputValue('#time'),+speed>0?196:0)
  }
  await page.setViewportSize({width:960,height:720})
  await shot('laptop',true)
  await page.setViewportSize({width:390,height:844})
  await shot('narrow',true)
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await page.reload()
  await ready()
  assert.deepEqual(await current(),approved.percent)
  await save('result',report)
  assert.deepEqual(errors,[])
  assert.ok(report.boards.every(b=>b.edge<1 && b.gap>0))
  console.log('OK',report.chrome)
} finally {
  await browser.close()
}
