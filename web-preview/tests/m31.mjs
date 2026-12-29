import { chromium } from 'playwright-core'
import { Chess } from 'chess.js'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { workDir } from '../scripts/m31-lock.mjs'
import { bounds } from '../game/motion.ts'
import metrics from '../game/motionMetrics.json' with {type:'json'}

const [take,run='qa'] = process.argv.slice(2)
const dir=workDir(take)
assert.match(run,/^[a-z0-9][a-z0-9_-]{0,40}$/i)
const out=new URL(run+'/',dir)
await mkdir(out)
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'})
const errors=[], shots=[], results={chrome:browser.version(),errors,shots}
const chess=new Chess()
const url=new URL('index.html',dir).href
const shot=async name=>{
  await page.screenshot({path:fileURLToPath(new URL(name+'.png',out))})
  shots.push(name)
}
const click=label=>page.getByRole('button',{name:label,exact:true}).click()
const status=()=>page.locator('.status').innerText()
const history=()=>page.locator('.moves b').evaluateAll(cells=>cells.map(c=>c.dataset.san))
const camera=()=>page.evaluate(()=>[...inspect.cam.position.toArray(),inspect.cam.zoom])
const panelRects=()=>page.evaluate(()=>['.status','.player.b','.history','.moves','.player.w','.again'].map(selector=>{
  const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect()
  return [x,y,width,height]
}))
async function checkView(yaw,elevation,side=chess.turn()){
  // Switching projection replaces the camera on the next rendered frame.
  await page.waitForFunction(angle=>{
    const {cam,scene}=window.inspect
    return Math.abs(Math.asin(-cam.getWorldDirection(scene.position.clone()).y)*180/Math.PI-angle)<.005
  },elevation,{timeout:4000})
  const [x,y,z]=await page.evaluate(()=>inspect.cam.getWorldDirection(inspect.scene.position.clone()).negate().toArray())
  const sign=side==='w'?1:-1
  const angles=[Math.atan2(sign*x,sign*z),Math.asin(y)]
  assert.deepEqual(angles.map(n=>Math.round(n*18000/Math.PI)/100 || 0),[yaw,elevation])
}
async function hint(){
  assert.equal(await page.locator('footer span').innerText(),'Kéo để xoay . Cuộn để thu phóng')
  assert.equal(await page.locator('footer output').count(),0)
}
const ready=async()=>page.waitForFunction(()=>window.inspect?.men().length && window.inspect?.cam,{},{timeout:45000})
const inspect=()=>page.evaluate(()=>window.inspect.men())
async function square(s) {
  const [x,y]=await page.evaluate(s=>{
    const {renderer,cam,scene}=window.inspect
    const {x,y,width,height}=renderer.domElement.getBoundingClientRect()
    const v=scene.position.clone().set((s.charCodeAt(0)-100.5)*.07,0,(4.5-Number(s[1]))*.07).project(cam)
    return [x+(1+v.x)*width/2,y+(1-v.y)*height/2]
  },s)
  await page.mouse.click(x,y)
}
async function verify(){
  await page.locator('.mode').waitFor()
  const expected=chess.board().flat().filter(Boolean).map(p=>p.color+p.type+p.square).sort()
  assert.deepEqual(await history(),chess.history())
  await page.waitForFunction(({expected,side})=>Math.sign(window.inspect.cam.position.z)===side &&
    JSON.stringify(window.inspect.men())===JSON.stringify(expected),{expected,side:chess.turn()==='w'?1:-1},{timeout:4000})
  assert.deepEqual(await page.locator('.player strong').allTextContents(),chess.isGameOver()?[]:['Đến lượt'])
  if(!chess.isGameOver()) assert.equal(await page.locator('.player.'+chess.turn()+' strong').count(),1)
  const poses=await page.evaluate(()=>{
    const men=[]
    inspect.scene.traverse(node=>{
      if (node.userData.square) men.push([node.userData.square,node.rotation.y])
    })
    return men
  })
  const all=chess.board().flat().filter(Boolean)
  for(const [square,yaw] of poses){
    const {color,type}=chess.get(square)
    const king=all.find(p=>p.type==='k' && p.color!==color).square
    const aim=chess.attackers(king,color).includes(square) || square[1]===(color==='w'?'8':'1')
    let target=aim?king:null
    if(type==='k' && color===chess.turn() && chess.isCheck()){
      const attackers=chess.attackers(square,color==='w'?'b':'w')
      const last=chess.history({verbose:true}).at(-1)?.to
      const distance=s=>Math.hypot(s.charCodeAt(0)-square.charCodeAt(0),s[1]-square[1])
      target=attackers.includes(last)?last:attackers.sort((a,b)=>distance(a)-distance(b))[0]
    }
    const angle=target ? Math.atan2(target.charCodeAt(0)-square.charCodeAt(0),square[1]-target[1]) : color==='w'?Math.PI:0
    assert.ok(Math.cos(yaw-angle)>1-1e-9,square+' heading')
  }
}
async function play(...steps){
  for(const m of steps){
    await square(m.slice(0,2))
    await square(m.slice(2,4))
    chess.move(m)
    await verify()
  }
}
async function restart(){
  await click('Chơi lại')
  if(!chess.isGameOver()) await click('Ván mới')
  chess.reset()
  await verify()
}

try{
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error' && !msg.text().includes('ERR_FAILED'))errors.push(msg.text().slice(0,200))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
  await page.addInitScript(height=>{
    // Observe the production render through Three's DevTools event, no game-side test API.
    window.__THREE_DEVTOOLS__=new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:r})=>{
      if(!r.isWebGLRenderer) return
      const orig=r.render
      window.inspect={renderer:r,frames:[],motion:[],men(){
        const men=[]
        this.scene?.traverse(node=>{
          if(!node.userData.square || !node.visible) return
          const {x,y,z}=node.position
          const file=Math.round(x/.07+3.5), rank=Math.round(4.5-z/.07)
          if(Math.abs(x-(file-3.5)*.07)+Math.abs(y)+Math.abs(z-(4.5-rank)*.07)>.000001) men.push('moving')
          else men.push(node.name+'abcdefgh'[file]+rank)
        })
        return men.sort()
      }}
      r.render=function(scene,cam){
        orig.call(this,scene,cam)
        Object.assign(window.inspect,{scene,cam})
        window.inspect.frames.push(performance.now())
        if(window.inspect.record){
          const frame={}
          scene.traverse(n=>{
            if(n.userData.square && n.visible){
              const rig=n.getObjectByName('KnightRoot')
              const pose=frame[n.userData.square]=[...n.position.toArray(),!!rig]
              if(rig){
                const point=n.position.clone()
                let lowRadius=0,bottom=Infinity,top=0,radius=0
                n.traverse(mesh=>{
                  if(!mesh.isSkinnedMesh)return
                  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
                    mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
                    const r=Math.hypot(point.x-n.position.x,point.z-n.position.z)
                    if(point.y<=height)lowRadius=Math.max(lowRadius,r)
                    radius=Math.max(radius,r)
                    bottom=Math.min(bottom,point.y)
                    top=Math.max(top,point.y)
                  }
                })
                pose.push({lowRadius,bottom,top,radius,advance:rig.position.z})
              }
            }
          })
          window.inspect.motion.push(frame)
        }
      }
    })
  },metrics.height/1000)
  await page.goto(url)
  await ready()
  await verify()
  results.dimensions=await page.evaluate(()=>{
    const {scene}=inspect
    const grid=scene.getObjectByName('Board64')
    const a=grid.geometry.attributes.position, v=scene.position.clone()
    const points=new Set()
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(grid.matrixWorld)
      const x=Math.round(v.x/.07),z=Math.round(v.z/.07)
      if(Math.abs(v.x-x*.07)+Math.abs(v.z-z*.07)>1e-7 || v.y!==0 || Math.max(Math.abs(x),Math.abs(z))>4)
        throw Error('Sai lưới bàn')
      points.add([x,z].join())
    }
    const pieces={}
    for(const type of 'pnbrqk'){
      const man=scene.getObjectByName('w'+type)
      let x=0,z=0,d=0,r=0,h=0,base=Infinity
      for(const mesh of man.children){
        const a=mesh.geometry.attributes.position
        for(let i=0;i<a.count;i++){
          v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrix).multiplyScalar(1000)
          x=Math.max(x,Math.abs(v.x))
          z=Math.max(z,Math.abs(v.z))
          d=Math.max(d,Math.abs(v.x)+Math.abs(v.z))
          r=Math.max(r,Math.hypot(v.x,v.z))
          h=Math.max(h,v.y)
          base=Math.min(base,v.y)
        }
      }
      pieces[type]={x,z,d,r,h,base}
    }
    return {points:points.size,pieces}
  })
  assert.equal(results.dimensions.points,81)
  for(const [type,p] of Object.entries(results.dimensions.pieces)){
    const b=bounds[type]
    for(const key of ['x','z','d','h','r'])
      assert.ok(b[key]>=p[key] && b[key]-p[key]<.1,type+' '+key)
    assert.ok(p.r<35 && p.h<=metrics.height && Math.abs(p.base)<.001,
      type+JSON.stringify(p))
  }
  results.initial=await page.evaluate(()=>{
    const {renderer,frames}=window.inspect
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {firstFrame:frames[0],gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      memory:renderer.info.memory,render:renderer.info.render,heap:performance.memory?.usedJSHeapSize}
  })
  await shot('initial')
  const idle=await panelRects()
  await square('b1')
  assert.equal(await status(),'♞')
  assert.deepEqual(await panelRects(),idle)
  await page.mouse.click(30,120)
  assert.equal(await status(),'')
  assert.deepEqual(await panelRects(),idle)
  await square('e7')
  assert.equal(await status(),'')
  await hint()
  assert.deepEqual(await page.locator('nav button').evaluateAll(c=>c.map(b=>b.ariaLabel)),['Thu nhỏ','Phóng to','Góc chơi'])
  await square('e2')
  await shot('selected')
  assert.equal(await status(),'♟')
  assert.deepEqual(await panelRects(),idle)
  assert.equal(await page.locator('.chosen').getAttribute('aria-label'),'Tốt Ivory e2')
  await hint()
  await square('e5')
  assert.match(await page.locator('.error').innerText(),/không hợp lệ/)
  await page.keyboard.press('Escape')
  assert.deepEqual(await panelRects(),idle)
  await verify()
  await play('e2e4','e7e5')
  console.log('opening')
  await square('g1')
  await square('f3')
  await page.locator('.playback button').first().evaluate(el=>el.click())
  await page.getByText('Tiếp tục',{exact:true}).waitFor({timeout:2500})
  await square('b8')
  await square('c6')
  assert.equal((await history()).length,3)
  await shot('paused')
  await checkView(0,63,'w')
  await click('Bỏ qua')
  chess.move('g1f3')
  await verify()
  await click('Chơi lại')
  await click('Hủy')
  await verify()
  await square('b8')
  await square('c6')
  // Headless Chrome keeps both tabs visible. Exercise the document signal explicitly.
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.getByText('Tiếp tục',{exact:true}).waitFor({timeout:3000})
  await click('Tiếp tục')
  chess.move('b8c6')
  await verify()
  await restart()
  async function record(step){
    await page.evaluate(()=>{inspect.motion=[];inspect.record=true})
    await play(step)
    return page.evaluate(()=>{inspect.record=false;return inspect.motion})
  }
  const jump=await record('g1f3')
  const air=jump.flatMap(f=>f.g1?.[4]?[f.g1[4]]:[])
  assert.ok(air.some(p=>p.bottom>.125)) // K03 folds the legs above the root's 121 mm peak.
  // b7 has a static root offset. The board owns all travel during K03.
  assert.ok(air.every(p=>Math.abs(p.advance-air[0].advance)<1e-8 &&
    p.bottom>-.000001 && p.lowRadius<.035 && p.radius<metrics.jump.radius/1000 && p.top<metrics.jump.top/1000))
  await restart()
  // Sample the two sharp bends at half speed so a busy frame cannot
  // skip the brief visit to the elbow of the L.
  async function speed(value){
    await click('Trình diễn')
    await page.locator('select').selectOption(String(value))
    await page.keyboard.press('Escape')
  }
  await speed(.5)
  await play('g2g4','e7e5')
  const elbow=await record('g1f3')
  assert.ok(elbow.some(f=>f.g1 && Math.abs(f.g1[2]-.105)<.002 && Math.abs(f.g1[0]-.175)<.01))
  assert.ok(elbow.every(f=>Object.values(f).every(p=>p[1]===0&&!p[3])))
  await restart()
  await play('e2e4','e7e5','f1c4','b8c6','f2f4','a7a6')
  const short=await record('g1f3')
  assert.ok(short.some(f=>f.g1 && Math.abs(f.g1[0]-.105)<.01 && Math.abs(f.g1[2]-.245)<.01))
  assert.ok(short.every(f=>Object.values(f).every(p=>p[1]===0&&!p[3])))
  await restart()
  await speed(1)
  await play('e2e4','e7e5')
  const diagonal=await record('f1b5')
  // The narrower c4 bishop needs 8.7 mm total clearance from r11.
  const retreat=(bounds.k.d+bounds.b.d+1-70)/2
  assert.ok(diagonal.some(f=>Math.abs(f.e1[0]*1000-(35-retreat))<.01 &&
    Math.abs(f.e1[2]*1000-(245+retreat))<.01 && f.f2[0]>.108 && f.d2[0]<-.038))
  assert.ok(diagonal.every(f=>Object.values(f).every(p=>!p[1])))
  results.motion={jump,elbow,short,diagonal}
  await restart()
  await square('b1')
  await square('c3')
  await page.getByText('Chơi lại',{exact:true}).evaluate(el=>el.click())
  await click('Ván mới')
  await verify()
  for(let i=0;i<3;i++) await click('Góc chơi')
  await checkView(0,89.99)
  await play('e2e4','e7e5','g1f3','b8c6','f1b5','a7a6','b5a4','g8f6','e1g1')
  await shot('castle')
  await play('f8e7','d2d3','e8g8')
  await click('Đi tức thì')
  console.log('castling')
  await restart()
  await play('e2e4','a7a6','e4e5','d7d5','e5d6')
  await shot('en-passant')
  assert.equal(await page.locator('.player.w .captures b').innerText(),'+1')
  await restart()
  const race=['a2a4','h7h5','a4a5','h5h4','a5a6','h4h3','a6b7','h3g2']
  await play(...race)
  await square('b7')
  await square('a8')
  await shot('promotion')
  assert.equal(await page.locator('.captures b').count(),0)
  await click('Hủy')
  await verify()
  for(const [step,name] of [['b7a8n','Mã'],['g2h1q','Hậu']]){
    await square(step.slice(0,2))
    await square(step.slice(2,4))
    await page.locator('dialog button').filter({hasText:name}).click()
    chess.move(step)
    await verify()
    assert.deepEqual(await page.locator('.captures b').allTextContents(),[name==='Mã'?'+7':'+6'])
  }
  await shot('promoted')
  // Leave both destination files empty for a quiet promotion. On capture
  // take the corner rooks. Compare actual GPU inputs with a surviving peer.
  results.promotions=[]
  for(const capture of [true,false])for(const [kind,name] of Object.entries({q:'Hậu',r:'Xe',b:'Tượng',n:'Mã'})){
    await restart()
    if(!capture)await play('g1f3','b8c6')
    await play(...race)
    for(const step of capture?['b7a8','g2h1']:['b7b8','g2g1']){
      const squareTo=step.slice(2),model=chess.turn()+kind
      await square(step.slice(0,2))
      await square(squareTo)
      await page.locator('.choices button').filter({hasText:name}).click()
      const move=chess.move(step+kind)
      assert.equal(!!move.captured,capture)
      await verify()
      const same=await page.evaluate(({squareTo,model})=>{
        const men=[]
        inspect.scene.traverse(node=>{if(node.userData.square)men.push(node)})
        const man=men.find(m=>m.userData.square===squareTo)
        const ref=men.find(m=>m.name===model && m!==man)
        return man?.name===model && !!ref && man.scale.equals(ref.scale) &&
          man.children.length===ref.children.length && man.children.every((m,i)=>{
            const other=ref.children[i]
            return m.geometry===other.geometry && m.material===other.material && m.matrix.equals(other.matrix)
          })
      },{squareTo,model})
      assert.ok(same,step+kind)
      results.promotions.push({squareTo,model,capture})
    }
  }
  console.log('promotions')
  await restart()
  await play('e2e4','d7d5','f1b5')
  assert.match(await status(),/Chiếu Vua Crimson/)
  assert.equal(await page.locator('.latest').textContent(),'♝b5+')
  await shot('check')
  await click('Đi tức thì')
  await play('c7c6','b5c6','b7c6')
  await click('Đi tức thì')
  await restart()
  await play('f2f3','e7e5','g2g4','d8h4')
  assert.match(await status(),/Crimson thắng.*Chiếu hết/s)
  await shot('mate')
  await restart()
  await play('g1f3','g8f6','f3g1','f6g8','g1f3','g8f6','f3g1','f6g8')
  assert.match(await status(),/Lặp thế ba lần/)
  await shot('draw')
  await restart()
  console.log('mate and draw')
  await checkView(0,63)
  await page.setViewportSize({width:960,height:720})
  await shot('small')
  await page.setViewportSize({width:1280,height:800})
  results.views=[]
  for(const [name,elevation] of [['close',48],['low',30],['top',89.99],['front',63]]){
    await click('Góc chơi')
    await checkView(0,elevation)
    const view=await page.evaluate(height=>{
      const {cam,scene,renderer}=inspect
      const project=(x,y,z)=>scene.position.clone().set(x,y,z).project(cam)
      const edge=Math.max(...[-.28,.28].flatMap(x=>[-.28,.28].flatMap(z=>[0,height].flatMap(y=>{
        const p=project(x,y,z)
        return [Math.abs(p.x),Math.abs(p.y)]
      }))))
      return {edge,near:renderer.domElement.clientWidth*project(.245,.05,.245).x}
    },metrics.height/1000)
    assert.ok(view.edge<1)
    results.views.push({name,...view})
    await shot(name)
    if(name==='low'||name==='close'){
      for(const file of 'abcdefgh'){
        await square(file+'2')
        assert.equal(await page.locator('.chosen').getAttribute('aria-label'),'Tốt Ivory '+file+'2')
        await page.keyboard.press('Escape')
      }
    }
  }
  const [close,low,,front]=results.views
  assert.ok(close.near>front.near*1.15 && low.near>close.near*1.10)
  async function drag(x,y,steps=2){
    await page.mouse.move(420,335)
    await page.mouse.down()
    await page.mouse.move(x,y,{steps})
    await page.mouse.up()
  }
  await page.evaluate(()=>{window.inspect.frames=[]})
  await drag(580,250,28)
  await checkView(-32,50.25)
  await hint()
  results.orbit=await page.evaluate(()=>window.inspect.frames)
  await shot('diagonal')
  const angle=await camera()
  await page.mouse.wheel(0,-150)
  await page.waitForTimeout(150)
  assert.ok((await camera())[3]>angle[3])
  await shot('zoom')
  await drag(10,700)
  await checkView(45,89.99)
  await drag(920,40)
  await checkView(-45,45.74)
  await drag(920,40)
  await checkView(-45,30)
  await shot('limit')
  await click('Góc chơi')
  await checkView(0,48)
  await drag(365,405)
  await click('Phóng to')
  await checkView(11,58.5)
  const white=await camera()
  await play('e2e4')
  await checkView(0,63)
  await square('g7')
  assert.equal(await page.locator('.chosen').getAttribute('aria-label'),'Tốt Crimson g7')
  await hint()
  await shot('selected-crimson')
  await page.keyboard.press('Escape')
  await drag(55,130)
  await checkView(45,32.25)
  await drag(920,720)
  await checkView(-45,89.99)
  await click('Góc chơi')
  await click('Góc chơi')
  await click('Thu nhỏ')
  await checkView(0,30)
  const black=await camera()
  await play('e7e5')
  assert.deepEqual(await camera(),white)
  await play('g1f3')
  assert.deepEqual(await camera(),black)
  await restart()
  await checkView(0,63)
  await play('e2e4')
  await shot('flip')
  await page.setViewportSize({width:390,height:844})
  await shot('narrow')
  await page.setViewportSize({width:1280,height:800})
  results.end=await page.evaluate(()=>({memory:inspect.renderer.info.memory,render:inspect.renderer.info.render}))
  await page.route('**/models.js',r=>r.abort(),{times:1})
  await page.reload()
  await page.locator('.flat').waitFor()
  await click('e2')
  await click('e4')
  assert.deepEqual(await history(),['e4'])
  await shot('missing')
  await click('Thử lại')
  await ready()
  await verify()
  await shot('recovered')
  await restart()
  await click('Đi tức thì')
  // Legal game with 28 captures. Play every ply via the projected 3D squares.
  const line=`a2a4 b7b5 a4b5 a7a5 a1a5 a8a5 f2f3 a5b5 c2c4 b5b2 c1b2 g7g6 b2h8 d7d5 c4d5 d8d5
    f3f4 d5d2 e1d2 e8d8 h8c3 f8h6 g2g3 h6f4 g3f4 d8e8 h2h3 c8h3 h1h3 e7e6 h3h7 g8f6 h7f7 e8f7
    c3f6 f7f6 b1c3 b8d7 d1c1 f6f5 c3b5 f5f4 c1c7 f4g4 c7d7 g4f5 d7e6 f5e6 d2c3 e6d7 b5d6 d7d6
    c3b4 d6c7 g1h3 c7b6 h3f4 b6a6 f4g6 a6b6 g6e5 b6c7 e5f7 c7d7 f7d6 d7d6 b4c4`.split(/\s+/)
  await play(...line)
  assert.equal(await page.locator('.turn').count(),34)
  assert.equal(await page.locator('.captures span').count(),28)
  assert.deepEqual(await page.locator('.captures b').allTextContents(),['+4'])
  await square('d6')
  results.layout=[]
  for(const [width,height] of [[1280,800],[960,720],[1280,600],[390,844],[844,390]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(200)
    await shot('material-'+width+'x'+height)
    const selected=await panelRects()
    await page.keyboard.press('Escape')
    assert.deepEqual(await panelRects(),selected)
    await square('d6')
    assert.equal(await status(),'♚')
    assert.deepEqual(await panelRects(),selected)
    const layout=await page.evaluate(()=>{
      const list=document.querySelector('.moves')
      const rows=[...document.querySelectorAll('.captures')].map(c=>new Set([...c.querySelectorAll('span')].map(s=>s.offsetTop)).size)
      return {width:innerWidth,height:innerHeight,rows,overflow:document.documentElement.scrollHeight-innerHeight,
        horizontal:document.documentElement.scrollWidth-innerWidth,list:list.clientHeight,top:list.scrollTop,
        bottom:list.scrollHeight-list.scrollTop-list.clientHeight}
    })
    results.layout.push(layout)
    console.log(layout)
    assert.ok(layout.rows.some(n=>n>=2) && layout.list>=28 && layout.top>0 && Math.abs(layout.bottom)<=1)
    assert.equal(layout.overflow+layout.horizontal,0)
  }
  await page.setViewportSize({width:1280,height:800})
  await page.locator('.moves').hover()
  await page.mouse.wheel(0,-1200)
  await page.waitForFunction(()=>document.querySelector('.moves').scrollTop===0)
  assert.equal(await page.evaluate(()=>scrollY),0)
  await page.keyboard.press('Escape')
  await play('d6e6')
  assert.ok(await page.locator('.moves').evaluate(el=>el.scrollTop+el.clientHeight>=el.scrollHeight-1))
  await restart()
  assert.equal(await page.locator('.captures').count(),0)
  assert.deepEqual(errors,[])
  console.log('OK',results.initial,results.end)
} catch(error) {
  await shot('failure')
  console.error(await status(),await history(),errors,await inspect().catch(()=>null))
  throw error
} finally {
  await writeFile(new URL('result.json',out),JSON.stringify(results,null,2))
  await browser.close()
}
