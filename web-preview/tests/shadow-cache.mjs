// Compare both shadow paths on identical frames. GPU readback here makes
// this test unsuitable for timing. Use m33c.mjs live for the latter.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {gameDir} from '../scripts/m31-lock.mjs'
import {center} from '../game/marks.ts'

const dir=gameDir(process.argv[2])
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text())})
  await page.addInitScript(()=>{
    window.__THREE_DEVTOOLS__=new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:gl})=>{
      if(!gl.isWebGLRenderer)return
      const render=gl.render,ctx=gl.getContext()
      const p=window.probe={gl,frames:0,checks:[]}
      gl.render=function(scene,camera){
        render.call(this,scene,camera)
        Object.assign(p,{camera,scene})
        const cache=scene.getObjectByName('Static shadows')
        if(!cache)return
        if(!cache.visible){
          if(p.playing){
            const shadow=scene.children.find(o=>o.isDirectionalLight && o.castShadow).shadow
            let residual=0
            scene.traverseVisible(o=>{if(o.layers.isEnabled(1))residual++})
            p.restored.push({mask:shadow.camera.layers.mask,residual})
            p.playing=false
          }
          return
        }
        p.playing=true
        if(++p.frames%5!==2)return
        const shadow=scene.children.find(o=>o.isDirectionalLight && o.castShadow).shadow
        const mask=shadow.camera.layers.mask
        const {drawingBufferWidth:w,drawingBufferHeight:h}=ctx
        function pixels(){
          const data=new Uint8Array(w*h*4)
          ctx.readPixels(0,0,w,h,ctx.RGBA,ctx.UNSIGNED_BYTE,data)
          return data
        }
        const actual=pixels(),triangles=gl.info.render.triangles
        shadow.camera.layers.set(0)
        cache.visible=false
        gl.shadowMap.needsUpdate=true
        render.call(this,scene,camera)
        const expected=pixels()
        cache.visible=true
        shadow.camera.layers.mask=mask
        let diff=0
        for(let i=0;i<actual.length;i++)if(actual[i]!==expected[i])diff++
        p.checks.push({diff,saved:gl.info.render.triangles-triangles})
      }
    })
  })
  await page.goto(new URL('index.html',dir).href)
  await page.waitForFunction(()=>window.probe?.scene?.getObjectByName('Board64')&&!document.querySelector('.loading'))
  await page.getByRole('button',{name:'Trình diễn'}).click()
  await page.getByRole('button',{name:'Tắt âm'}).click()
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{probe.restored=[]})
  const line=['e2e4','d7d5','e4d5','d8d5','c2c4','a7a6','c4d5','g8f6','g1f3','e7e6','f1e2','f8e7','e1g1','e8g8']
  for(const [index,move] of line.entries()){
    for(const square of [move.slice(0,2),move.slice(2)]){
      const [x,y]=await page.evaluate(pos=>{
        const {scene,camera,gl}=probe
        const r=gl.domElement.getBoundingClientRect()
        const v=scene.position.clone().fromArray(pos).project(camera)
        return [r.x+(1+v.x)*r.width/2,r.y+(1-v.y)*r.height/2]
      },center(square).toArray())
      await page.mouse.click(x,y)
    }
    await page.waitForFunction(i=>document.querySelectorAll('.moves b').length===i+1 &&
      Math.sign(probe.camera.position.z)===(i%2?1:-1) && !probe.scene.getObjectByName('Static shadows').visible,index)
    assert.deepEqual(errors,[])
  }
  const {checks,restored}=await page.evaluate(()=>({checks:probe.checks,restored:probe.restored}))
  assert.deepEqual(restored,line.map(()=>({mask:1,residual:0})))
  console.log({frames:checks.length,changed:checks.filter(c=>c.diff),maxSaved:Math.max(...checks.map(c=>c.saved))})
  assert.ok(checks.length>10 && checks.some(c=>c.saved>1000000))
  assert.ok(checks.every(c=>c.diff===0))
}finally{await browser.close()}
