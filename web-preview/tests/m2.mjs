import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
import {writeFile,mkdir,readFile} from 'node:fs/promises'
import {hash} from '../scripts/glb.mjs'
import {m2WorkDir} from '../scripts/m2-lock.mjs'
import {execFileSync} from 'node:child_process'

const [take,mode='contact',option]=process.argv.slice(2)
assert.match(mode,/^(contact|16|24|demo)$/)
const dir=new URL(mode+'/',m2WorkDir(take))
const manifest=JSON.parse(await readFile(new URL('manifest.json',dir)))
for(const [file,sha] of [
  ['../../../6e/m2/motion.glb',manifest.queen],
  ['../../../knight-runtime/r6/48/knight.glb',manifest.knight],
  ['../recovery/motion.glb',manifest.recovery?.hash],
  ['../'+manifest.shards?.cells.length+'.bin',manifest.shards?.hash]
])if(sha)assert.equal(hash(await readFile(new URL(file,dir))),sha,file)
if(manifest.audio){
  const {rate,channels,sha256,impactPeak,impactStart}=manifest.audio
  const bytes=await readFile(new URL('audio.f32',dir))
  assert.equal(hash(bytes),sha256)
  const mix=new Float32Array(Uint8Array.from(bytes).buffer)
  assert.equal(mix.length,rate*channels*manifest.recovery.end/30)
  const peak=mix.reduce((best,v,i)=>Math.abs(v)>Math.abs(mix[best])?i:best,0)
  assert.equal(Math.floor(peak/channels),impactStart+impactPeak)
  assert.equal(impactStart+impactPeak,Math.round(manifest.impact.impactFrame*rate/30))
  // No audio outside the two move recordings and the one impact recording.
  const [first,last]=manifest.slides
  const quiet=(a,b)=>assert.ok(mix.subarray(a*channels,b*channels).every(x=>x===0))
  quiet(75600,impactStart)
  quiet(impactStart+51840,last.from*1600)
  quiet(last.from*1600+75600-last.offset,mix.length/channels)
  for(const slide of [first,last]){
    const start=slide.from*1600
    assert.equal(Math.round(slide.to*1600),start+62813-slide.offset)
    assert.equal(Math.round(slide.brake*1600),start+46787-slide.offset)
  }
}
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1152,height:784}})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',msg=>{if(msg.type()==='warning')console.log(msg.text().slice(0,140))})
  await page.addInitScript(()=>{const queue=new Set()
    window.requestAnimationFrame=cb=>{queue.add(cb);return cb}
    window.cancelAnimationFrame=cb=>queue.delete(cb)
    window.nextFrame=now=>{const pending=[...queue];queue.clear();for(const cb of pending)cb(now)}})
  await page.goto(new URL('index.html',dir).href)
  await page.waitForFunction(()=>window.m2,{},{polling:100,timeout:15000})
  const sample=async (frame,name,view)=> {
    const {image,state}=await page.evaluate(({frame,view})=>{
      const m=window.m2
      if(frame<m.state().frame)m.stop(0)
      if(!m.state().playing)m.play()
      m.advance(frame-m.state().frame)
      if(view){
        m.camera.position.set(...view)
        m.orbit.target.copy(m.hit)
        m.orbit.update()
      }
      m.render()
      return {image:document.querySelector('canvas').toDataURL('image/jpeg',.94).split(',')[1],state:m.state()}
    },{frame,view})
    await writeFile(new URL(name+'.jpg',dir),Buffer.from(image,'base64'))
    return state
  }
  const {marker,end}=await page.evaluate(()=>({marker:m2.marker,end:m2.end}))
  for(const [f,name] of [[0,'start'],[marker-1,'before'],[marker-.001,'touch'],[marker,'impact'],[marker+3,'after'],[end,'end']])
    console.log(name,await sample(f,name))
  for(const [name,view] of Object.entries({front:[0,62,220],left:[-170,65,65],right:[170,65,65],back:[0,65,-120],close:[90,92,111]}))
    await sample(marker-.001,name,view)
  await page.evaluate(()=>m2.stop(0))
  const qa=await page.evaluate(({mode,marker,end,delay,slides})=>{
    const m=window.m2
    const check=(ok,label)=>{if(!ok)throw Error(label+' '+JSON.stringify(m.state()))}
    const click=id=>document.getElementById(id).click()
    const home=m.camera.position.clone(), focus=m.orbit.target.clone()
    const initial=m.scene.children.length
    click('play')
    const distance=Math.hypot(60,60)
    const approach=[m.state().chair[2]]
    check(Math.abs(approach[0]+2*distance)<.001,'b8')
    for(const f of [7,slides[0].brake,slides[0].to,19+delay]){
      m.advance(f-m.state().frame)
      approach.push(m.state().chair[2])
    }
    check(approach[1]>approach[0] && approach[2]>approach[1] && approach[3]>approach[2]
      && Math.abs(approach[3]-10)<.001 && Math.abs(approach[4]-10)<.001,'Approach')
    m.advance(marker-m.state().frame)
    const nearest=obj=>{
      const point=m.hit.clone()
      let gap=Infinity
      obj.traverse(o=>{
        if(!o.isMesh)return
        for(let i=0;i<o.geometry.attributes.position.count;i++){
          o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld)
          gap=Math.min(gap,point.distanceTo(m.hit))
        }
      })
      return gap
    }
    const qa={approach,chairGap:nearest(m.chair),horseGap:nearest(m.victim.getObjectByName('horse'))}
    check(qa.chairGap<3 && qa.horseGap<3,'Contact '+JSON.stringify(qa))
    if(mode!=='contact'){
      const live=m.system.live
      qa.count=live.length
      qa.pivotError=Math.max(...live.map(({mesh,pivot})=>mesh.position.distanceTo(pivot.clone().applyMatrix4(m.pieceData.pose))))
      qa.minProjection=Math.min(...live.map(({body})=>m.dir.dot(body.linvel())))
      check(qa.count===m.pieceData.parts.length && qa.pivotError<.001 && qa.minProjection>0,'Swap')
      // Track horizontal range from e5 over the entire lifetime, including rebounds.
      const reach=live.map(()=>0)
      const {movers,world,hz,lifetime,floor}=m.system
      const throne=movers[0].body
      check(movers.length===2 && throne.numColliders()===2 && throne.isKinematic(),'Colliders')
      qa.throneHits={}
      qa.floorHits={}
      qa.maxPositionError=0
      const record=(collider,other,table,i,step)=>{
        world.contactPair(collider,other,manifold=>{
          for(let j=0;j<manifold.numContacts();j++){
            if(manifold.contactImpulse(j)>.002)table[i]??=Math.round(1000*step/hz)
          }
        })
      }
      for(let step=0;step<Math.round(lifetime*hz);step++){
        m.system.update(step/hz)
        for(const {body,frames} of movers){
          const target=frames[step]
          qa.maxPositionError=Math.max(qa.maxPositionError,target.position.distanceTo(body.translation()))
          const q=body.rotation()
          check(Math.abs(target.rotation.dot(target.rotation.clone().set(q.x,q.y,q.z,q.w)))>.99999,'Rotation')
        }
        live.forEach(({mesh,body},i)=>{
          for(let k=0;k<2;k++)record(body.collider(0),throne.collider(k),qa.throneHits,i,step)
          record(body.collider(0),floor,qa.floorHits,i,step)
          const p=mesh.position
          reach[i]=Math.max(reach[i],Math.hypot(p.x-m.victim.position.x,p.z-m.victim.position.z))
        })
        if(step===Math.round(34*hz/30))qa.heights=live.map(p=>p.mesh.position.y)
      }
      check(Object.keys(qa.throneHits).length>0 && qa.maxPositionError<.001,'Kinematic sweep')
      qa.radiusMm=Math.max(...reach)
      check(qa.radiusMm>60 && qa.radiusMm<90,'Spread '+qa.radiusMm)
      check(qa.heights.every(y=>Number.isFinite(y) && y>0 && y<80),'Floor '+qa.heights)
      m.advance(43)
      check(!m.system.world && !live.length && !movers.length,'Expiry')
    }
    click('reset')
    if(mode!=='demo')return qa
    click('play')
    m.advance(marker+1)
    check(m.state().audio && m.state().dust,'Effects')
    click('play')
    const paused=m.state()
    m.advance(30)
    check(!paused.audio && JSON.stringify(paused)===JSON.stringify(m.state()),'Pause')
    click('play')
    click('sound')
    check(!m.state().audio && m.state().playing,'Mute')
    click('skip')
    check(!m.state().visible && !m.state().live && !m.state().dust && !m.state().playing,'Skip')
    click('play')
    m.advance(marker+2)
    click('reset')
    check(!m.state().impacts && m.state().visible && !m.system.world && !m.state().audio,'Reset')
    click('sound')
    qa.runs=[]
    for(let i=0;i<20;i++){
      const speed=[.5,1,2][i%3]
      document.getElementById('speed').selectedIndex=i%3
      click('play')
      const start=performance.now()
      for(const local of [10,72,91,96,108,114,135,154,188,215,231]){
        const f=local+delay
        window.nextFrame(start+f/(.03*speed))
        if(local===96)check(m.state().impacts===1 && m.state().live===16,'Dropped frame')
      }
      const s=m.state()
      check(s.frame===end && !s.playing && s.impacts===1 && !s.audio && !s.dust && !s.visible,'Replay')
      check(!m.system.world && !s.live && m.scene.children.length===initial,'Cleanup')
      check(m.camera.position.distanceTo(home)<1e-4 && m.orbit.target.distanceTo(focus)<1e-4,'Camera')
      check(Math.hypot(s.chair[0],s.chair[1],s.chair[2]-Math.hypot(60,60))<.01,'e5')
      qa.runs.push({speed,impacts:s.impacts,chair:s.chair,objects:m.scene.children.length,...m.renderer.info.memory})
    }
    check(new Set(qa.runs.map(r=>r.geometries+','+r.textures)).size===1,'GPU resources')
    click('reset')
    return qa
  },{mode,marker,end,delay:manifest.delay,slides:manifest.slides})
  qa.chrome=browser.version()
  await writeFile(new URL('qa.json',dir),JSON.stringify(qa,null,2))
  if(mode==='demo'){
    for(const [name,view] of Object.entries({front:[0,60,206],left:[-185,62,40],right:[185,62,40],back:[0,65,-148],diag:[124,94,155]})){
      for(const f of [114,127,138,148,154,164,180,189,215])await sample(f+manifest.delay,name+f,view)
      await page.evaluate(()=>m2.stop(0))
    }
  }
  if(option==='video'){
    const frames=new URL('frames/',dir)
    await mkdir(frames)
    for(let i=0;i<=end*2;i++)await sample(i/2,'frames/'+String(i).padStart(4,'0'))
    for(const [file,fps] of [['normal',60],['slow',30]])
      execFileSync('ffmpeg',['-v','error','-framerate',String(fps),'-i','frames/%04d.jpg',...(mode==='demo'?['-f','f32le','-ar',String(fps*800),'-ac','2','-i','audio.f32','-c:a','aac','-b:a','160k']:[]),'-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-movflags','faststart',file+'.mp4'],{cwd:fileURLToPath(dir)})
  }
  const names=['before',mode==='contact'?'touch':'impact','after']
  execFileSync('ffmpeg',['-v','error','-y',...names.flatMap(name=>['-i',name+'.jpg']),
    '-filter_complex','hstack=inputs=3,scale=1920:-2','-frames:v','1','-q:v','2','contact.jpg'],{cwd:fileURLToPath(dir)})
  assert.deepEqual(errors,[])
}finally{await browser.close()}
