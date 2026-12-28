import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { loadPieces } from '../scripts/m31-pieces.ts'
import { Match } from '../game/match.ts'
import { center, contactShadow } from '../game/marks.ts'
import { clip, origin, target } from './attack.ts'

type Take={height:number,peak:number,frames:number[][],fragments:Record<string,number[][]>}
declare global {
  interface Window { study:{data:Record<string,string>,motion:{takes:Record<string,Take>}} }
  interface Uint8ArrayConstructor { fromBase64(value:string):Uint8Array<ArrayBuffer> }
}
const get=<E extends HTMLElement=HTMLElement>(id:string)=>document.querySelector<E>(id)!
const height=get<HTMLSelectElement>('#height'), time=get<HTMLInputElement>('#time')
const speed=get<HTMLSelectElement>('#speed'), play=get('#play'), gap=get<HTMLInputElement>('#gap')
const modes=document.querySelectorAll<HTMLButtonElement>('nav button')

const q=new T.Quaternion(),v=new T.Vector3()
function sample(obj:T.Object3D,keys:number[][],frame:number) {
  const i=Math.floor(frame*2), u=frame*2-i
  const a=keys[i], b=keys[i+1]??a
  obj.position.fromArray(a).lerp(v.fromArray(b),u).multiplyScalar(.001)
  obj.quaternion.fromArray(a,3).slerp(q.fromArray(b,3),u)
}

function freshStone() {
  // Grain in the planar cut UVs. Share one texture across all fresh surfaces.
  const n=512, pixels=new Uint8Array(n*n*4)
  let seed=33
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<n*n;i++){
    const x=i%n, y=Math.floor(i/n)
    const vein=Math.sin(.2*x+.43*y+3*Math.sin(x*.15)+noise()*2)
    const value=205+32*(noise()-.5)+35*(noise()-.5)+12*vein
    pixels.set([value,value,value,255],4*i)
  }
  const map=new T.DataTexture(pixels,n,n)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return [0xffe8bb,0xb95149].map(color=>new T.MeshStandardMaterial({
    name:'Fresh',color,roughness:.94,map,bumpMap:map,bumpScale:.00048
  }))
}

function debris(stage:T.Group) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const c=canvas.getContext('2d')!,g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.5,'#ffffff70');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  const map=new T.CanvasTexture(canvas)
  const bursts=[[clip.launch,origin,18],[clip.impact,target,26],[clip.land,target,40]] as const
  const clouds=bursts.map(([,point,count],j)=>Array.from({length:count},(_,i)=>{
    const particle=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,color:j===1?0xb87e60:0xe1cba4}))
    stage.add(particle)
    const a=2.4*i, r=.5+.5*Math.sin(i*728.3)
    return (t:number,h:number)=>{
      particle.visible=t>0 && t<1
      if(!particle.visible)return
      // The landing forces dust out from under the rim in a low, widening front.
      const radius=j===2 ? 14+(44+30*r)*(1-(1-t)**6)
        : 7+(j===0?26:65)*(1-(1-t)**3)*(.4+.6*r)
      const size=(j===0?6:j===1?10:21)*(1+t*2)*(.45+r)
      particle.position.copy(point).add(v.set(Math.cos(a)*radius,
        (j===1?h*(1-t):1)+(j===2?6:15)*4*t*(1-t)*r,Math.sin(a)*radius)).multiplyScalar(.001)
      particle.scale.set(size,j===2?size*.38:size,1).multiplyScalar(.001)
      particle.material.opacity=.82*(1-t)**1.6
    }
  }))
  const grit=new T.InstancedMesh(new T.TetrahedronGeometry(.001),
    new T.MeshStandardMaterial({color:0xc9a17c,roughness:.85}),36)
  grit.frustumCulled=false
  stage.add(grit)
  const stone=new T.Object3D()
  return (f:number,h:number)=>{
    const t=(f-clip.impact)/clip.fps
    grit.visible=t>0 && t<.55
    if(grit.visible){
      for(let i=0;i<grit.count;i++){
        const angle=i*2.4, r=.5+.5*Math.sin(i*128.3)
        const d=9+(22+55*r)*(1-Math.exp(-7*t))
        const y=Math.max(1,h+190*r*t-2100*t*t)
        stone.position.copy(target).add(v.set(d*Math.cos(angle),y,d*Math.sin(angle))).multiplyScalar(.001)
        stone.rotation.set(i+t*18,angle+t*33,t*16)
        stone.scale.set(1,.6,1.45).multiplyScalar((.6+r)*(1-T.MathUtils.smoothstep(t,.32,.55)))
        stone.updateMatrix()
        grit.setMatrixAt(i,stone.matrix)
      }
      grit.instanceMatrix.needsUpdate=true
    }
    clouds.forEach((cloud,j)=>{
      for(const update of cloud)update((f-bursts[j][0])/[12,7,18][j],h)
    })
  }
}

async function main(){
  const {data,motion}=window.study
  const load=async(name:string)=>Uint8Array.fromBase64(data[name]).buffer
  const glb=async(name:string)=>new GLTFLoader().parseAsync(await load(name),'')
  const [board,models,pawn,chips,gauge]=await Promise.all([
    glb('board.glb'),loadPieces(load),glb('pawn'),glb('chips'),glb('gauge')
  ])
  const palette:T.MeshStandardMaterial[]=await pawn.parser.getDependencies('material')
  const canvas=get<HTMLCanvasElement>('canvas')
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.001,4)
  const controls=new OrbitControls(camera,canvas)
  controls.maxPolarAngle=Math.PI*.495
  controls.minZoom=.6
  controls.maxZoom=8
  const sun=new T.DirectionalLight(0xfff1df,2.24),rim=new T.DirectionalLight(0xd6ecff,1.25)
  sun.position.set(-.33,.84,.29)
  rim.position.set(.15,.2,-.52)
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow,{normalBias:.00032,bias:-.00012,radius:3})
  Object.assign(sun.shadow.camera,{near:.1,far:2})
  scene.add(board.scene,sun,rim,new T.HemisphereLight(0xf4f8ff,0xb1c7ce,1.56))
  board.scene.traverse(o=>o.receiveShadow=true)
  const battle=new T.Group(),pair=new T.Group(),lineup=new T.Group(),split=new T.Group()
  const shadow=contactShadow()
  function shade(group:T.Group){
    const mesh=new T.Mesh(new T.PlaneGeometry(.058,.058),new T.MeshBasicMaterial({
      map:shadow,transparent:true,depthWrite:false}))
    mesh.rotation.x=-Math.PI/2
    group.add(mesh)
    return mesh
  }
  function stone(side:number){
    const mesh=pawn.scene.children[0].clone() as T.Mesh
    mesh.material=palette[side]
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
  const striker=stone(0),victim=stone(1),block=gauge.scene.getObjectByName('Gauge')!
  const feet=[shade(battle),shade(battle)]
  const dust=debris(battle)
  const broken=chips.scene
  battle.add(striker,victim,block,broken,gauge.scene)
  block.castShadow=block.receiveShadow=true
  for(const piece of [victim,block])piece.position.copy(target).multiplyScalar(.001)
  const white=stone(0),red=stone(1)
  white.position.x=-.035
  red.position.x=.035
  pair.add(white,red)
  for(const o of [white,red])shade(pair).position.set(o.position.x,.0001,0)
  // Only batch the fixed opening tableau. Actors keep their independent transforms.
  const ranks=palette.map(material=>{
    const rank=new T.InstancedMesh(white.geometry,material,8)
    rank.castShadow=rank.receiveShadow=true
    return rank
  })
  const pads=new T.InstancedMesh(feet[0].geometry,feet[1].material.clone(),32)
  lineup.add(...ranks,pads)
  const matrix=new T.Matrix4()
  for(const [i,man] of new Match().position.men.entries()){
    const position=center(man.square), yaw=man.color==='w'?Math.PI:0
    if(man.type==='p'){
      const file=man.square.charCodeAt(0)-97
      ranks[Number(man.color==='b')].setMatrixAt(file,matrix.makeRotationY(yaw).setPosition(position))
    }else{
      const piece=models.create(man.type,man.color)
      piece.position.copy(position)
      piece.rotation.y=yaw
      lineup.add(piece)
    }
    position.y=.0001
    pads.setMatrixAt(i,matrix.makeRotationX(-Math.PI/2).setPosition(position))
  }
  split.add(...broken.children.map(o=>o.clone()))
  const fresh=freshStone()
  function tint(group:T.Group,side:number) {
    group.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.castShadow=o.receiveShadow=true
      if(o.material.name==='Fresh')o.material=fresh[side]
      else if(o.material.name!=='Stone')o.material=palette[side]
    })
  }
  tint(gauge.scene,0)
  const original=new T.Group()
  for(const [i,color] of ['w','b'].entries()){
    const o=models.create('p',color)
    o.position.x=i?.035:-.035
    original.add(o)
    shade(original).position.set(o.position.x,.0001,0)
  }
  const baseline=get('#baseline')
  baseline.onclick=()=>{
    renderer.shadowMap.needsUpdate=true
    pair.visible=!pair.visible
    original.visible=!pair.visible
    baseline.textContent=pair.visible?'So với M3.2':'Về mẫu mới'
    get('#detail').textContent=pair.visible?'M3.3A · 6.000 tam giác':'M3.2 · Màu đỉnh'
    draw()
  }
  scene.add(lineup,battle,pair,split,original)
  let mode='attack', side=0, frame=0,playing=false,last=0
  let take=motion.takes.pawn
  function draw(){
    if(mode==='attack'){
      renderer.shadowMap.needsUpdate=true
      const probe=height.value!=='pawn', age=frame-clip.impact
      sample(striker,take.frames,frame)
      block.visible=probe && age<0
      victim.visible=!probe && age<0
      block.scale.y=take.height/59
      const group=probe?gauge.scene:broken
      for(const parts of [broken,gauge.scene]){
        parts.visible=parts===group && age>=0 && frame<79
        if(!parts.visible)continue
        for(const part of parts.children){
          sample(part,take.fragments[part.name],age)
          part.scale.set(1,probe?take.height/59:1,1).multiplyScalar(1-T.MathUtils.smoothstep(frame,71,79))
        }
      }
      feet[0].position.copy(striker.position).y=.0001
      feet[0].material.opacity=Math.max(0,1-striker.position.y/.025)
      feet[1].position.copy(victim.position).y=.0001
      feet[1].visible=age<0
      dust(frame,take.height)
      time.value=String(frame)
      const phase=frame<8?'Xoay':frame<clip.launch?'Lấy đà':frame<=clip.apex?'Bật nhảy':age<0?'Lao xuống':frame<clip.land?'Nghiền':'Tiếp đất'
      get('output').textContent=phase+' · F'+(+frame.toFixed(1))
    }
    renderer.render(scene,camera)
  }
  function resize(){
    const ratio=canvas.clientWidth/canvas.clientHeight
    const h=mode==='board'?.78:mode==='attack'?(take.peak+108)/1000:mode==='pair'?.115:.136
    const half=h*.5*Math.max(1,(mode==='pair'?1.4:1)/ratio)
    Object.assign(camera,{left:-half*ratio,right:half*ratio,top:half,bottom:-half})
    camera.updateProjectionMatrix()
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    draw()
  }
  function reset(){
    const full=mode==='board',attack=mode==='attack'
    const extent=full?.53:attack?.24:.14
    Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent})
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate=true
    controls.target.set(0,full?.02:attack?(take.peak+52)*.0005:mode==='pair'?.03:.045,0)
    const direction=full?[0,Math.tan(63*Math.PI/180),1]:attack?[-.52,.32,1]:[.23,.29,1]
    camera.position.fromArray(direction).normalize().add(controls.target)
    camera.zoom=1
    controls.update()
    resize()
  }
  let animation=0
  function stop(){
    cancelAnimationFrame(animation)
    playing=false
    play.textContent=frame===0?'Phát':frame===clip.end?'Phát lại':'Tiếp tục'
  }
  function show(next:string){
    mode=next
    const active=mode==='attack'
    take=motion.takes[height.value]
    frame=0
    stop()
    for(const button of modes)button.setAttribute('aria-pressed',String(button.dataset.mode===mode))
    height.hidden=get('#transport').hidden=!active
    get('#side').hidden=!active && mode!=='chips'
    get('#spread').hidden=mode!=='chips'
    battle.visible=active
    split.visible=mode==='chips'
    pair.visible=mode==='pair'
    original.visible=false
    baseline.hidden=!pair.visible
    baseline.textContent='So với M3.2'
    lineup.visible=mode==='board'
    striker.material=palette[side]
    victim.material=palette[1-side]
    tint(broken,1-side)
    tint(split,side)
    battle.rotation.y=side*Math.PI
    const name=palette[side].name
    const labels:Record<string,string[]>={
      attack:['The Stone Squasher',name+' · Đế lên '+Math.round(take.peak)+' mm'],
      board:['Thế khai cuộc','16 Tốt · 96.000 tam giác'],
      chips:['Mặt gãy',name+' · 12 mảnh'],
      pair:['Ivory và Crimson','Cùng lưới · 6.000 tam giác']
    }
    get('h2').textContent=labels[mode][0]
    get('#detail').textContent=labels[mode][1]
    reset()
  }
  function tick(now:number){
    if(!playing)return
    frame=Math.min(clip.end,frame+Math.max(0,now-last)*clip.fps*Number(speed.value)/1000)
    last=now
    draw()
    if(frame>=clip.end)stop()
    else animation=requestAnimationFrame(tick)
  }
  play.onclick=()=>{
    if(playing)return stop()
    if(frame>=clip.end)frame=0
    last=performance.now()
    playing=true
    play.textContent='Tạm dừng'
    animation=requestAnimationFrame(tick)
  }
  for(const button of modes)button.onclick=()=>show(button.dataset.mode!)
  time.oninput=()=>{frame=Number(time.value);stop();draw()}
  get('#hit').onclick=()=>{frame=clip.impact;stop();draw()}
  get('#side').onclick=()=>{side=1-side;show(mode)}
  height.onchange=()=>show(mode)
  get('#angle').onclick=reset
  function spread(){
    renderer.shadowMap.needsUpdate=true
    split.children.forEach(o=>{
      const pivot=motion.takes.pawn.fragments[o.name][0]
      const delta=Number(gap.value)*.01
      o.position.fromArray(pivot).sub(target).multiplyScalar(.001)
      o.position.x*=1+delta*1.7
      o.position.z*=1+delta*1.7
      o.position.y+=(2-Number(o.name[5]))*delta*.021
    })
    draw()
  }
  gap.oninput=spread
  controls.addEventListener('change',draw)
  document.onvisibilitychange=()=>{if(document.hidden)stop()}
  new ResizeObserver(resize).observe(canvas)
  get('#error').hidden=true
  spread()
  show('attack')
}
main().catch(error=>{
  get('#error').textContent='Không mở được mẫu Tốt. Kiểm tra data.js và WebGL.'
  console.error(error)
})
