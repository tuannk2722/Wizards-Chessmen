import * as T from 'three'
import { queenMaterials } from './queen-m2.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { DynamicFramingCamera } from './framing.js'

const $ = id=>document.getElementById(id)
const canvas=$('stage'), V=T.Vector3
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,1,2000)
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
scene.background=new T.Color(0x172629)
camera.position.set(285,335,372)
const orbit=new OrbitControls(camera,canvas)
orbit.target.set(0,30,48)
orbit.maxPolarAngle=1.48
orbit.minDistance=180
orbit.maxDistance=1000
orbit.enablePan=false
orbit.update()
const light=new T.DirectionalLight(0xffe3c3,2.5)
light.position.set(180,360,160)
light.castShadow=true
Object.assign(light.shadow.camera,{left:-300,right:300,top:300,bottom:-300,far:1000})
light.shadow.mapSize.set(1536,1536)
light.shadow.normalBias=.35
scene.add(light,new T.HemisphereLight(0xfff7e4,0xb5ceea,1.65))
function mesh(geometry,color,transparent=false){
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,transparent,roughness:.62}))
  scene.add(m)
  return m
}
const tile=new T.BoxGeometry(60,6,60)
for(let x=-4;x<4;x++) for(let z=-3;z<5;z++){
  const m=mesh(tile,(x+z)%2?0x536970:0x97a59c)
  m.position.set(x*60,-3,z*60+25)
  m.receiveShadow=true
}
const pieces=[97,95,78].map((height,i)=>{
  const profile=[[0,0],[18,0],[18,5],[14,9],[15,12],[10,17],[7,46],[13,50],[13,54],[9,56],[14,68],[12,78],[16,83],[16,94],[0,94]]
  const m=mesh(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y*height/94)),32),i===2?0x8c493e:0xead4af,true)
  m.castShadow=true
  return m
})
const narrow=pieces[0].geometry
const wide=new T.BoxGeometry(58,97,58).translate(0,48.5,0)
const chips=Array.from({length:24},(_,i)=>{
  const m=mesh(new T.IcosahedronGeometry(i<9?1.6:3),i<9?0xe0b87b:0xffe7bc,true)
  m.visible=false
  m.material.depthWrite=false
  return m
})
let audio
const sources=new Set()
function silence(){
  for(const source of sources) source.stop()
  sources.clear()
}
function noise(hz,duration,gain){
  if(!audio || !$('sound').checked) return
  const buf=audio.createBuffer(1,Math.ceil(duration*audio.sampleRate),audio.sampleRate)
  const data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*gain*(1-i/data.length)**2
  const src=audio.createBufferSource(), filter=audio.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=hz
  src.buffer=buf
  src.playbackRate.value=+$('speed').value
  src.connect(filter).connect(audio.destination)
  src.onended=()=>sources.delete(src)
  sources.add(src)
  src.start()
}
async function start(){
  const {marker,point,edge,bytes}=window.clip6e
  delete window.clip6e
  const gltf=await new GLTFLoader().parseAsync(Uint8Array.fromBase64(bytes).buffer,'')
  const {scene:root,animations}=gltf
  const apply=await queenMaterials(gltf)
  apply('Crimson')
  const group=new T.Group()
  group.scale.setScalar(1000)
  group.add(root)
  scene.add(group)
  root.traverse(m=>{
    if(!m.isMesh)return
    m.castShadow=true
    m.frustumCulled=false
    if(!m.isSkinnedMesh)m.material=new T.MeshStandardMaterial({color:m.name.includes('Probe55')?0xffda96:0xa83625})
  })
  const mixer=new T.AnimationMixer(root)
  const action=mixer.clipAction(animations[0]).setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  const end=Math.round(animations[0].duration*30)
  function pose(f){
    action.paused=false
    mixer.setTime(Math.fround(f/30))
    group.updateMatrixWorld(true)
  }
  // Conservative swept bounds include both ends of each quarter-frame interval.
  const sweep=[], chair=root.getObjectByName('ThroneMesh')
  const probe=root.getObjectByName('Probe55')
  const performer=[]
  root.traverse(m=>{if(m.isMesh && m!==probe && m!==chair)performer.push(m)})
  let previous
  for(let i=0;i<=end*4;i++){
    pose(i/4)
    const box=new T.Box3().setFromObject(chair,true)
    const body=new T.Box3()
    for(const m of performer)body.expandByObject(m,true)
    if(previous)sweep.push([previous[0].union(box).expandByScalar(.5),previous[1].union(body).expandByScalar(.5)])
    previous=[box,body]
  }
  pose(0)
  const bounds=new T.Box3().setFromObject(probe,true)
  const obstructing=new Set()
  const hit=new V(...point)
  const emission=new V(...edge)
  let shot,frame=0,playing=false,impacts=0,blocked=false,last=0
  const cinematic=()=>$('auto').checked && !$('reduce').checked
  $('reduce').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
  function render(){
    renderer.render(scene,camera)
    $('count').value='F'+Math.floor(frame+1e-8)+' / '+end+' · Impact ×'+impacts
    $('bar').value=frame
    $('play').textContent=playing?'Tạm dừng':frame===end?'Phát lại':'Phát'
  }
  function clear(){
    playing=false
    silence()
    for(const m of chips)m.visible=false
    shot?.restore()
    shot=null
  }
  function reset(){
    clear()
    frame=impacts=0
    pose(0)
    root.getObjectByName('Probe55').visible=true
    const layout=$('layout').value
    pieces[0].position.set(60,0,layout==='block'?25:145)
    pieces[0].geometry=layout==='fade' ? wide : narrow
    pieces[0].scale.x=pieces[0].scale.z=layout==='avoid' ? .56 : layout==='block' ? 1.36 : 1
    pieces[1].position.set(-60,0,145)
    pieces[2].position.set(-120,0,25)
    obstructing.clear()
    for(const m of pieces){
      const box=new T.Box3().setFromObject(m,true)
      if(sweep.some(pair=>pair.some(s=>s.intersectsBox(box))))obstructing.add(m)
    }
    blocked=obstructing.size>0
    $('status').value=blocked?'Vướng cung · Ẩn tạm':'Hậu Front · Khối thử 55 mm'
    render()
  }
  function finish(){
    clear()
    frame=end
    pose(end)
    $('status').value='Đã trả góc chơi'
    render()
  }
  function advance(delta){
    if(!playing)return
    const next=Math.min(frame+delta,end)
    const cross=f=>frame<f && f<=next
    for(const [f,hz,len,vol] of [[10,430,.36,.14],[55,810,.23,.16],[89,580,.22,.32],[marker,280,.31,1.6],[marker,2400,.105,.56],[marker+2,1350,.21,.31],[marker+9,970,.18,.14]]){
      if(cross(f))noise(hz,len,vol)
    }
    if(cross(marker))impacts++
    frame=next
    if(frame===end)return finish()
    pose(frame)
    shot.update(frame/30,end/30,cinematic())
    const t=(frame-marker)/30
    const footprint=new T.Box3().setFromObject(probe,true)
    const fallen=footprint.getCenter(new V())
    const spread=footprint.getSize(new V()).multiplyScalar(.5)
    chips.forEach((m,i)=>{
      const dust=i>=9
      const life=dust ? .54 : .6
      m.visible=t>=0 && t<life && !$('reduce').checked
      if(!m.visible)return
      const fade=1-T.MathUtils.smoothstep(t,life-.16,life)
      if(dust){
        // Move the emitter with the falling block, then spread along the board.
        const drift=T.MathUtils.smoothstep(t,0,.21)
        m.position.lerpVectors(emission,fallen,drift)
        m.position.y=T.MathUtils.lerp(emission.y,4+15*t,drift)
        m.position.x+=Math.cos(i*7)*(3+drift*(spread.x+18*t))
        m.position.z+=Math.sin(i*7)*(3+drift*(spread.z+18*t))
        m.scale.setScalar(.8+4*t)
        m.material.opacity=.2*fade
      }else{
        // Closed-form ballistics in mm. Re-evaluate from Impact even after a dropped frame.
        const gravity=3900, radius=1.6, vy=55+i*10
        const landing=(vy+Math.sqrt(vy*vy+2*gravity*(emission.y-radius)))/gravity
        const age=Math.max(0,t-landing)
        const rebound=(gravity*landing-vy)*.32
        const roll=(1-Math.exp(-7*age))/7
        const travel=Math.min(t,landing)+roll
        m.position.copy(emission)
        m.position.x+=(-132+90*Math.sin(i*7))*travel-i%4
        m.position.z+=60*Math.cos(i*5)*travel
        m.position.y=t<landing ? emission.y+vy*t-gravity*t*t/2 :
          radius+Math.max(0,rebound*age-gravity*age*age/2)
        m.rotation.set(i+travel*18,i*2+travel*8,travel*42)
        m.material.opacity=fade
        m.castShadow=fade>.5
      }
    })
    render()
  }
  function play(){
    if(playing){
      playing=false
      audio?.suspend()
      render()
      return
    }
    if(frame===end)reset()
    if($('sound').checked && window.AudioContext){
      try{audio??=new AudioContext();audio.resume().catch(()=>{})}catch{audio=null}
    }
    if(!shot){
      shot=new DynamicFramingCamera(new V(0,0,25),new V(0,0,85),marker/30,1,{camera,orbit,point:hit,pieces,bounds,obstructing})
      $('status').value=blocked?'Ẩn quân vướng':!cinematic()?'Góc chơi':!shot.shot?'Góc dự phòng':shot.shot.blocked.length?'Mờ quân chắn':shot.avoided?'Đã né quân chắn':'Góc thoáng'
    }
    playing=true
    last=performance.now()
    render()
  }
  function resize(){
    camera.aspect=canvas.clientWidth/canvas.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    render()
  }
  orbit.addEventListener('start',()=>{
    if(shot){shot.manual=true;$('status').value='Điều khiển tay'}
  })
  orbit.addEventListener('change',()=>{if(!playing)render()})
  $('play').disabled=false
  $('play').onclick=play
  $('reset').onclick=reset
  $('skip').onclick=finish
  $('layout').onchange=reset
  $('sound').onchange=()=>{if(!$('sound').checked)silence()}
  $('speed').onchange=()=>{for(const s of sources)s.playbackRate.value=+$('speed').value}
  for(const id of ['reduce','auto'])$(id).onchange=()=>{
    if(shot){shot.restoreCamera();shot.manual=!cinematic();shot.update(frame/30,end/30,cinematic())}
    if($('reduce').checked)for(const m of chips)m.visible=false
    render()
  }
  window.onresize=resize
  resize()
  reset()
  function tick(now){
    if(playing){
      advance(Math.max(0,now-last)*.03*Number($('speed').value))
      last=now
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  window.combat={advance,reset,play,finish,camera,orbit,pieces,sweep,root,hit,chips,
    state:()=>({frame,playing,impacts,blocked,angle:shot?.shot?.angle,manual:shot?.manual,
      shadow:pieces.map(m=>m.castShadow),visible:pieces.map(m=>m.visible),opacity:pieces.map(m=>m.material.opacity),fx:chips.filter(m=>m.visible).length,audio:sources.size})}
}
start().catch(e=>{$('status').value=e.message;throw e})
