import {effects} from './m2-sound.js'
import {ShatterSystem,readCells} from './shatter.js'
import * as T from 'three'
import {queenMaterials} from './queen-m2.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {DynamicFramingCamera} from './framing.js'

const $ = id=>document.getElementById(id)
const canvas=$('stage'), V=T.Vector3
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,1,2000)
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
scene.background=new T.Color(0x172629)
camera.position.set(410,375,330)
const orbit=new OrbitControls(camera,canvas)
orbit.target.set(0,30,-35)
orbit.maxPolarAngle=1.48
orbit.minDistance=65
orbit.maxDistance=1200
orbit.enablePan=false
orbit.update()
const light=new T.DirectionalLight(0xffe3c3,2.5)
light.position.set(180,360,160)
light.castShadow=true
Object.assign(light.shadow.camera,{left:-300,right:300,top:300,bottom:-300,far:1000})
light.shadow.mapSize.set(1536,1536)
light.shadow.normalBias=.35
scene.add(light,new T.HemisphereLight(0xfff7e4,0xb5ceea,1.65))
// +Z follows b8-e5 with d6 as the clip origin. Files increase to the right from White.
const board=new T.Group()
board.rotation.y=-Math.PI/4
scene.add(board)
const tile=new T.BoxGeometry(60,6,60)
const stone=[0x536970,0x97a59c].map(color=>new T.MeshStandardMaterial({color,roughness:.65}))
for(let file=0;file<8;file++) for(let rank=1;rank<=8;rank++){
  const square=new T.Mesh(tile,stone[(file+rank+1)%2])
  square.position.set((file-3)*60,-3,(6-rank)*60)
  square.receiveShadow=true
  board.add(square)
}
const distance=Math.hypot(60,60)
async function piece(bytes,variant,triangles){
  const gltf=await new GLTFLoader().parseAsync(Uint8Array.fromBase64(bytes).buffer,'')
  const group=new T.Group(), root=gltf.scene
  group.scale.setScalar(1000)
  group.add(root)
  scene.add(group)
  ;(await queenMaterials(gltf))(variant)
  let count=0
  root.traverse(m=>{
    if(!m.isMesh)return
    m.castShadow=true
    m.frustumCulled=false
    if(m.isSkinnedMesh)count+=m.geometry.index.count/3
  })
  if(count!==triangles)throw Error('Sai lưới '+variant)
  return {group,root,clip:gltf.animations[0]}
}

async function start(){
  const {manifest,queen,knight,shards,tracks,sound}=window.demo
  delete window.demo
  const {impactFrame:marker,impactPoint,attackReach}=manifest.impact
  const hit=new V(...impactPoint)
  const {group,root,clip}=await piece(queen,'Crimson',47522)
  const victim=(await piece(knight,'Ivory',48000)).group
  victim.rotation.y=3*Math.PI/4
  victim.position.z=distance
  const bounds=new T.Box3().setFromObject(victim,true)
  const chair=root.getObjectByName('ThroneMesh')
  if(chair.geometry.index.count!==6900*3)throw Error('Sai ngai')
  chair.material=new T.MeshStandardMaterial({color:0xa83625,roughness:.56})
  const probe=root.getObjectByName('Probe55')
  clip.tracks=clip.tracks.filter(t=>!t.name.startsWith(probe.name+'.'))
  probe.removeFromParent()
  const recovery=manifest.recovery
  if(recovery){
    const names={position:'translation',quaternion:'rotation',scale:'scale',morphTargetInfluences:'weights'}
    for(const t of clip.tracks){
      const [name,path]=t.name.split('.')
      const values=new Float32Array(Uint8Array.fromBase64(tracks[name+'.'+names[path]]).buffer)
      const width=t.getValueSize()
      if(values.length!==41*width || t.times.length!==115)throw Error(t.name)
      for(const [src,dst] of [[0,114],[40,54]]){
        const a=values.slice(src*width,(src+1)*width)
        const b=t.values.slice(dst*width,(dst+1)*width)
        const same=sign=>a.every((v,i)=>Math.abs(v-sign*b[i])<1e-5)
        if(!same(1) && !(path==='quaternion' && same(-1)))throw Error('Lệch nối '+t.name)
      }
      t.times=Float32Array.from({length:155},(_,i)=>i/30)
      t.values=new Float32Array([...t.values,...values.subarray(width)])
    }
    clip.resetDuration()
  }
  const mixer=new T.AnimationMixer(root)
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  const system=await ShatterSystem.create({scene,center:board.localToWorld(new V(30,-3,90)),rotation:board.quaternion})
  const pieceData=shards && {
    root:victim,parts:readCells(manifest.shards.cells,Uint8Array.fromBase64(shards).buffer),
    surface:victim.getObjectByName('horse').material,
    fracture:new T.MeshStandardMaterial({color:0xffe4be,roughness:.98,side:T.DoubleSide}),
    pose:new T.Matrix4().makeRotationFromQuaternion(victim.quaternion).setPosition(victim.position)
  }
  if(pieceData)system.prepare(pieceData.parts)
  const dir=new V(...manifest.impact.impactDir)
  const {delay,slides}=manifest
  const end=recovery?.end??((shards?150:114)+delay)
  const audio=effects(sound && new Float32Array(Uint8Array.fromBase64(sound).buffer))
  $('sound').disabled=!recovery
  const sync=()=>audio.sync(frame,+$('speed').value,playing && !!recovery && $('sound').checked)
  const dust=new T.Group()
  scene.add(dust)
  const puff=document.createElement('canvas')
  puff.width=puff.height=64
  const ctx=puff.getContext('2d')
  const fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'white')
  fade.addColorStop(1,'transparent')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,64,64)
  const map=new T.CanvasTexture(puff)
  for(let i=0;i<34;i++){
    dust.add(new T.Sprite(new T.SpriteMaterial({map,color:0xffe2bc,transparent:true,depthWrite:false})))
  }
  function particles(){
    const t=(frame-marker)/30
    dust.visible=!!recovery && t>=0 && t<.66 && !$('reduce').checked
    if(!dust.visible)return
    dust.children.forEach((m,i)=>{
      const drift=1-Math.exp(-5*t)
      m.position.copy(hit).addScaledVector(dir,drift*45)
      m.position.x+=Math.sin(i*7)*drift*31
      m.position.y+=Math.cos(i*3)*drift*23-40*t*t
      m.position.z+=Math.sin(i*4)*drift*38
      m.scale.setScalar(3+drift*(13+i%9))
      m.material.opacity=.17*(1-t/.66)**2
    })
  }
  $('bar').max=end
  const approach=distance-attackReach
  // Integral of a velocity ramp, cruise and brake. Stop exactly on the WAV transient.
  function travel(f,{from,brake,to,mm}){
    const t=T.MathUtils.clamp(f,from,to)-from
    const up=7, down=to-brake, duration=to-from
    const area=duration-(up+down)/2
    if(t<up)return mm*t*t/(2*up*area)
    if(t<brake-from)return mm*(t-up/2)/area
    return mm*(1-(duration-t)**2/(2*down*area))
  }
  function pose(f){
    action.paused=false
    // Release and sit using the matching approach poses in reverse order.
    let sample=f<19+delay ? 19*f/(19+delay) : f-delay
    if(recovery && f>recovery.landing)sample=f<=recovery.seated
      ? 54-(f-recovery.landing) : Math.max(0,19*(recovery.arrival-f)/26)
    mixer.setTime(Math.fround(sample/30))
    group.position.z=approach
    if(sample<=19){
      const z=f<=19+delay ? approach-slides[0].mm+travel(f,slides[0])
        : approach+travel(f,slides[1])
      group.position.z+=z-chair.getWorldPosition(new V()).z
    }
    group.updateMatrixWorld(true)
  }
  // Half extents and offsets in the local axes of the approved models (mm).
  const paths=shards && system.bakeMotion(t=>pose(marker+t*30),[
    {node:chair,shapes:[
      {box:[18.8,14.8,12.4],offset:[0,14.8,-9.5],skin:.35},
      {box:[17.5,12,3.5],offset:[0,41.3,-18.2],skin:.35}
    ]},
    {node:root.getObjectByName('Root'),shapes:[
      {cylinder:[33,15],offset:[0,33,0]}
    ]}
  ])
  let shot,frame=0,playing=false,impacts=0,last=0
  const cinematic=()=>$('auto').checked && !$('reduce').checked
  $('reduce').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
  function render(){
    particles()
    renderer.render(scene,camera)
    $('count').value='F'+Math.floor(frame)+' / '+end+' · Impact ×'+impacts
    $('bar').value=frame
    $('play').textContent=playing?'Tạm dừng':frame===end?'Phát lại':'Phát'
  }
  function stop(f){
    playing=false
    system.clear()
    audio.stop()
    shot?.restore()
    shot=null
    frame=f
    if(!f)impacts=0
    victim.visible=!f
    pose(f)
    $('status').value=recovery?'Crimson × Ivory　·　16 mảnh':shards?'Thử vỡ · '+pieceData.parts.length+' mảnh':'Đo tiếp xúc · Mã tĩnh'
    render()
  }
  function updateCamera(){
    // Let the entire approach read before settling into the approved combat shot.
    const time=frame<48 ? .45*frame/48 : frame/30
    shot.update(time,end/30,cinematic())
  }
  function advance(delta){
    if(!playing)return
    const next=Math.min(frame+delta,end)
    if(frame<marker && marker<=next){
      pose(marker)
      impacts++
      if(shards)system.strike(pieceData,hit,dir,manifest.impact.force,paths)
      else victim.visible=false
    }
    if(impacts)system.update((next-marker)/30)
    frame=next
    if(frame===end)return stop(end)
    pose(frame)
    updateCamera()
    render()
  }
  function play(){
    if(frame===end)stop(0)
    shot??=new DynamicFramingCamera(new V(0,0,approach+23),victim.position,marker/30,1,
      {camera,orbit,point:hit,pieces:[],bounds})
    playing=!playing
    sync()
    last=performance.now()
    render()
  }
  function resize(){
    camera.aspect=canvas.clientWidth/canvas.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    render()
  }
  orbit.addEventListener('start',()=>{if(shot)shot.manual=true})
  orbit.addEventListener('change',()=>{if(!playing)render()})
  for(const id of ['play','reset','skip'])$(id).disabled=false
  $('speed').onchange=$('sound').onchange=sync
  $('play').onclick=play
  $('reset').onclick=()=>stop(0)
  $('skip').onclick=()=>stop(end)
  for(const id of ['reduce','auto'])$(id).onchange=()=>{
    if(shot){shot.restoreCamera();shot.manual=false;updateCamera()}
    render()
  }
  window.onresize=resize
  resize()
  stop(0)
  function tick(now){
    if(playing){
      advance(Math.max(0,now-last)*.03*Number($('speed').value))
      last=now
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  window.m2={advance,stop,play,camera,orbit,root,victim,chair,hit,marker,render,end,system,pieceData,scene,renderer,dir,
    state:()=>({frame,playing,impacts,audio:audio.active(),dust:dust.visible,live:system.live.length,visible:victim.visible,chair:chair.getWorldPosition(new V()).toArray()})}
}
start().catch(e=>{$('status').value=e.message;throw e})
