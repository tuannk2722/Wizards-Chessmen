import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import validator from 'gltf-validator'
import approved from '../../assets/characters/knight/scale.json' with {type:'json'}
import bishop from '../../assets/characters/bishop/scale.json' with {type:'json'}
import { hash } from '../scripts/glb.mjs'

const take=process.argv[2]
assert.match(take,/^[a-z][a-z0-9-]{0,30}$/)
assert.notEqual(take,approved.take)
assert.notEqual(take,bishop.take)
const dir=new URL('../../artifacts/scale-review/'+take+'/',import.meta.url)
const qa=new URL('chrome-bishop/',dir)
const read=name=>readFile(new URL(name,dir))
const model=await read('bishop.glb')
const knight=await read('knight.glb')
const meta=JSON.parse(await read('bishop.json'))
assert.equal(hash(model),meta.glb)
assert.equal(hash(await read('bishop.blend')),meta.blend)
assert.equal(hash(knight),approved.sha256['knight.glb'])
const pinned=meta.glb===bishop.sha256['bishop.glb']
if (pinned) {
  assert.equal(meta.blend,bishop.sha256['bishop.blend'])
  assert.equal(hash(await read('bishop.json')),bishop.sha256['bishop.json'])
}
const payload='window.candidate="'+knight.toString('base64')+'";window.bishop="'+model.toString('base64')+'";'
assert.equal(hash(await read('candidate.js')),hash(payload))
const {issues}=await validator.validateBytes(model)
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,5)))
await mkdir(qa)
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:1550,height:920}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,200))})
  const ready=()=>page.waitForSelector('body[data-ready=true]')
  await page.goto(new URL('index.html',dir).href)
  await ready()
  const choose=(id,value)=>page.selectOption('#'+id,value)
  const shot=async(name,full=false)=>{
    const path=fileURLToPath(new URL(name+'.jpg',qa))
    return (full?page:page.locator('#stage')).screenshot({path,type:'jpeg',quality:94})
  }
  const data=await page.evaluate(()=>{
    const {after,metrics,areas}=window.review
    function layers(color) {
      const model=after.create('b',color), parts=[]
      model.updateMatrixWorld(true)
      model.traverse(mesh=>{if(mesh.isMesh) parts.push(mesh)})
      return parts
    }
    const w=layers('w'), b=layers('b')
    const shared=w.every((mesh,i)=>mesh.geometry===b[i].geometry && mesh.matrixWorld.equals(b[i].matrixWorld)
      && mesh.geometry.attributes.color && !mesh.material.color.equals(b[i].material.color))
    let floor=Infinity
    const bounds=()=>({min:[Infinity,Infinity],max:[-Infinity,-Infinity]})
    const all=bounds(), feet=bounds()
    function expand(box,v) {
      for(const [i,n] of [v.x,v.z].entries()){
        box.min[i]=Math.min(box.min[i],n)
        box.max[i]=Math.max(box.max[i],n)
      }
    }
    for(const mesh of w) {
      const v=mesh.position.clone()
      for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).multiplyScalar(1000)
        floor=Math.min(floor,v.y)
        expand(all,v)
        if (mesh.name==='bishop_bodyfigure' && v.y<=.25) expand(feet,v)
      }
    }
    const centre=box=>box.min.map((v,i)=>(v+box.max[i])/2)
    const triangles=Object.fromEntries(w.map(m=>[m.name,m.geometry.index.count/3]))
    return {metrics,areas,shared,floor,triangles,allXZ:centre(all),feetXZ:centre(feet)}
  })
  const {high,low,radius,triangles}=meta.preview
  const {width,depth,height}=data.metrics.after.b
  if (pinned) {
    assert.ok((await page.textContent('#version option[value=after]')).includes(bishop.take))
    for (const key of ['width','depth','height','radius']) {
      assert.equal(+data.metrics.after.b[key].toFixed(7),bishop[key+'Mm'])
    }
  }
  assert.deepEqual(data.triangles,Object.fromEntries(Object.entries(triangles).map(([id,n])=>[id.replace('.',''),n])))
  assert.ok([width,depth,height].every((v,i)=>Math.abs(v-(high[i]-low[i]))<.001))
  assert.ok(Math.abs(data.metrics.after.b.radius-radius)<.001)
  assert.ok(data.shared && Math.abs(data.floor)<.01)
  assert.ok(data.allXZ.every(v=>Math.abs(v)<.1) && data.feetXZ.every(Number.isFinite))
  assert.ok(data.metrics.after.b.radius<35)
  assert.ok(Math.abs(data.metrics.after.n.radius-approved.radiusMm)<.001)
  assert.ok(data.areas.after.b.every(v=>v>0))
  assert.notDeepEqual(data.areas.after.b,data.areas.before.b)
  assert.equal(await page.inputValue('#piece'),'b')
  assert.equal(await page.inputValue('#scale-n'),'100')
  await shot('room',true)
  await page.uncheck('#guides')
  // Draw immediately after changing the view, before Chrome discards the WebGL buffer.
  async function sheet(name,views,cols=2) {
    const encoded=await page.evaluate(({views,cols})=>{
      const view=document.getElementById('view')
      const canvas=document.querySelector('canvas')
      const sheet=document.createElement('canvas')
      const width=Math.round(canvas.width*.72), height=Math.round(canvas.height*.72)
      sheet.width=width*cols
      sheet.height=(height+34)*Math.ceil(views.length/cols)
      const ctx=sheet.getContext('2d')
      ctx.fillStyle='#253a34'
      ctx.fillRect(0,0,sheet.width,sheet.height)
      ctx.font='18px "Segoe UI"'
      ctx.fillStyle='#eed5aa'
      views.forEach((id,i)=>{
        view.value=id
        view.dispatchEvent(new Event('change'))
        const x=i%cols*width, y=Math.floor(i/cols)*(height+34)
        ctx.drawImage(canvas,x,y+34,width,height)
        ctx.fillText(view.selectedOptions[0].textContent,x+16,y+25)
        if(document.getElementById('version').value==='split') ctx.fillText('Tượng ứng viên',x+width/2+16,y+25)
      })
      return sheet.toDataURL('image/jpeg',.94)
    },{views,cols})
    await writeFile(new URL(name+'.jpg',qa),Buffer.from(encoded.split(',')[1],'base64'))
  }
  await sheet('views',['front','oblique','left','right','back','89.99'])
  await sheet('details',['book','crozier','seam','cuffs','hem','under'])
  await sheet('board-angles',['30','48','63','rear63'])
  await choose('version','after')
  const boxes=page.locator('#layers input:visible')
  assert.equal(await boxes.count(),7)
  async function show(keep) {
    for (const box of await boxes.all()) await box.setChecked(keep.includes(await box.inputValue()))
  }
  const body='bishop_bodyfigure', fabric='bishop_bodyfabric'
  await show([body])
  await sheet('body',['front','oblique','right','left','back','under'])
  await show([body,'bishop_book','bishop_crozier'])
  await sheet('hands',['book','crozier','thumb','palm','cuffs','seam'])
  await choose('view','thumb')
  assert.ok(Math.abs(await page.evaluate(()=>window.review.camera.near)-1.497)<.0001)
  await choose('view','front')
  assert.equal(await page.evaluate(()=>window.review.camera.near),.001)
  await show([body,fabric,'bishop_cope'])
  await sheet('cope',['seam','oblique','back','hem'])
  await show([body,fabric,'bishop_bodysleeveL','bishop_bodysleeveR'])
  await sheet('sleeves',['front','cuffs','right','left'])
  // Plan §10.3. The near-vertical silhouette excludes props, guides and floor shadow.
  await show(Object.keys(data.triangles).filter(id=>!['bishop_book','bishop_crozier'].includes(id)))
  await page.check('#mono')
  data.bodyXZ=await page.evaluate(()=>{
    const view=document.getElementById('view')
    view.value='89.99'
    view.dispatchEvent(new Event('change'))
    const {renderer,camera}=window.review
    const gl=renderer.getContext(), w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const pixels=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    let x=0,z=0,total=0
    for(let i=0;i<w*h;i++){
      const weight=pixels[i*4+3]
      x+=weight*((i%w+.5)/w-.5)
      z-=weight*((Math.floor(i/w)+.5)/h-.5)
      total+=weight
    }
    return [x*(camera.right-camera.left),z*(camera.top-camera.bottom)].map(n=>1000*n/total)
  })
  assert.ok(data.bodyXZ.every(Number.isFinite))
  await page.uncheck('#mono')
  await page.click('#showAll')
  assert.equal(await page.locator('#layers input:visible:checked').count(),7)
  await choose('view','oblique')
  await shot('ivory')
  await choose('side','b')
  await shot('crimson')
  await choose('mode','pair')
  await choose('view','63')
  await shot('pair')
  await choose('side','w')
  await choose('mode','line')
  await sheet('line',['front','63','back','89.99'])
  await choose('mode','crowd')
  await shot('crowd')
  await choose('mode','knight')
  assert.equal(await boxes.count(),12)
  await choose('mode','bishop')
  await page.setViewportSize({width:390,height:844})
  await shot('narrow',true)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.reload()
  await ready()
  assert.deepEqual(errors,[])
  const result={chrome:browser.version(),sha256:hash(model),issues,data,errors}
  await writeFile(new URL('checks.json',qa),JSON.stringify(result,null,2))
  console.log('OK',result.chrome,result.sha256,data.metrics.after.b,data.areas.after.b)
} finally {
  await browser.close()
}
