import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {workDir} from '../scripts/m31-lock.mjs'
import {encounter} from '../game/duel.ts'
import {center} from '../game/marks.ts'

// Reproduce the reported h8×h1 at the exact viewport, with the player's
// low perspective preset. Substitute only the development page's FEN.
const dir=workDir(process.argv[2])
const code=await readFile(new URL('game.js',dir),'utf8')
assert.equal(code.split(encounter).length,2)
const body=code.replace(encounter,'k6q/8/8/8/8/8/8/1K5N b - - 0 1')
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:600},reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/game.js',route=>route.fulfill({contentType:'application/javascript',body}))
  await page.addInitScript(()=>{
    window.__THREE_DEVTOOLS__=new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:gl})=>{
      if(!gl.isWebGLRenderer)return
      const render=gl.render,p=window.probe={gl,frames:[]}
      gl.render=function(scene,cam){
        render.call(this,scene,cam)
        if(gl.getRenderTarget())return
        Object.assign(p,{scene,cam})
        const stage=scene.getObjectByName('Queen × Knight')
        if(!stage || p.frames.length>=75)return
        let top=-Infinity
        const v=scene.position.clone()
        stage.getObjectByName('KnightRoot').parent.parent.traverse(m=>{
          if(!m.isSkinnedMesh)return
          for(let i=0;i<m.geometry.attributes.position.count;i++){
            m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).project(cam)
            top=Math.max(top,v.y)
          }
        })
        if(p.frames.length===35)p.image=gl.domElement.toDataURL()
        p.frames.push({top,cinematic:!!cam.manual && cam.fov===36})
      }
    })
  })
  await page.goto(new URL('m32.html',dir).href)
  await page.waitForFunction(()=>window.probe?.scene?.getObjectByName('Board64')&&!document.querySelector('.loading'))
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  await click('Trình diễn')
  await click('Tắt âm')
  await page.keyboard.press('Escape')
  for(let i=0;i<2;i++)await click('Góc chơi')
  await page.waitForFunction(()=>Math.abs(probe.cam.position.y/probe.cam.position.length()-.5)<1e-5)
  await page.evaluate(()=>{probe.scene.__r3f.root.getState().clock.getDelta=()=>1/60})
  for(const square of ['h8','h1']){
    const [x,y]=await page.evaluate(pos=>{
      const {scene,cam,gl}=probe
      const r=gl.domElement.getBoundingClientRect()
      const v=scene.position.clone().fromArray(pos).project(cam)
      return [r.x+(1+v.x)*r.width/2,r.y+(1-v.y)*r.height/2]
    },center(square).toArray())
    await page.mouse.click(x,y)
  }
  await page.waitForFunction(()=>probe.frames.length===75)
  const {image,...result}=await page.evaluate(()=>({
    image:probe.image,frames:probe.frames,width:probe.gl.domElement.width,height:probe.gl.domElement.height
  }))
  await writeFile(new URL('edge.png',dir),Buffer.from(image.split(',')[1],'base64'),{flag:'wx'})
  await writeFile(new URL('edge.json',dir),JSON.stringify(result,null,2),{flag:'wx'})
  const top=Math.max(...result.frames.map(f=>f.top))
  console.log(result.width,result.height,top)
  assert.deepEqual(errors,[])
  assert.ok(result.frames[35].cinematic && top<1 && top>0)
}finally{await browser.close()}
