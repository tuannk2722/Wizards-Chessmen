import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBB } from 'three/addons/math/OBB.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { ShatterSystem, readCells } from '../study/shatter.js'
import { sweptParts, type Targets } from './fracture.ts'
import { freshStone } from './pawnDust.ts'
import contactsData from '../../assets/animations/scale-pawn.json' with {type:'json'}
import { closestContact, planDuel, travel, turn } from './duel.ts'
import { duelAudio, type Playback } from './duelAudio.ts'
import { halfBoard } from './dimensions.ts'
import { mountedFactor as knightScale, queenFactor } from './scaledPieces.ts'
import type { loadPieces } from './scaledPieces.ts'
import type { Transaction } from './match.ts'
import { createShot, type Visibility } from './shot.ts'

type Pieces=Awaited<ReturnType<typeof loadPieces>>
type Camera=T.PerspectiveCamera|T.OrthographicCamera
type Slide={from:number,brake:number,to:number}
type Contact={attackReach:number,bindOffset:number[],
  impactFrame:number,impactPoint:number[],impactDir:number[],force:number,seatOffset?:number[]}
type KnightContact=Contact & {knightYaw:number,knightScale:number}
type CombatData={
  metadata:{
    delay:number,slides:Slide[],cells:unknown[],files:Record<string,{bytes:number,sha256:string}>
    contact:KnightContact,near:{straight:KnightContact,diagonal:KnightContact}
    options:Record<'far'|'straight'|'diagonal',(KnightContact & {visibility:Visibility})[]>
    audio:{rate:number,impactStart:number,impactPeak:number}
  }
  data:Record<string,string>
}
declare global {interface Window { combat?:CombatData }}
const throneContacts=contactsData.thronePawn
const V=T.Vector3
const {smoothstep}=T.MathUtils
const prepare=.21
const scaled=(values:number[])=>values.map(value=>value*queenFactor)
const seat=[
  {box:[18.8,14.8,12.4],offset:[0,14.8,-9.5],skin:.35},
  {box:[17.5,12,3.5],offset:[0,41.3,-18.2],skin:.35}
].map(({box,offset,skin})=>({box:scaled(box),offset:scaled(offset),skin:skin*queenFactor}))

function makeDust() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')!
  const fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'white')
  fade.addColorStop(1,'transparent')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,64,64)
  const map=new T.CanvasTexture(canvas)
  const dust=new T.Group()
  dust.name='Dust'
  const sprites=Array.from({length:34},()=>new T.Sprite(new T.SpriteMaterial({
    map,color:0xffe2bc,transparent:true,depthWrite:false
  })))
  dust.add(...sprites)
  function update(t:number,point:T.Vector3,dir:T.Vector3,color:T.Color) {
    dust.visible=t>=0 && t<.66
    if(!dust.visible)return
    const drift=1-Math.exp(-5*t)
    sprites.forEach((m,i)=>{
      m.position.copy(point).addScaledVector(dir,drift*45)
      m.position.x+=Math.sin(i*7)*drift*31
      m.position.y+=Math.cos(i*3)*drift*23-40*t*t
      m.position.z+=Math.sin(i*4)*drift*38
      m.scale.setScalar(3+drift*(13+i%9))
      m.material.color.copy(color)
      m.material.opacity=.17*(1-t/.66)**2
    })
  }
  function dispose(){
    for(const m of sprites)m.material.dispose()
    map.dispose()
  }
  return {dust,update,dispose}
}

export async function loadCombat({metadata,data}:CombatData,pieces:Pieces,targets:Targets={}) {
  const knight=pieces.knight
  const {contact:far,near,delay,slides,cells}=metadata
  if(!knight || cells.length!==16 || [far,near.straight,near.diagonal,...Object.values(metadata.options).flat()].some(c=>
    !Number.isFinite(c.knightScale) || Math.abs(c.knightScale-knightScale)>1e-9))
    throw Error('Sai cụm Mã')
  async function bytes(name:string) {
    const file=metadata.files[name]
    const buffer=Uint8Array.fromBase64(data[name]).buffer
    const digest=await crypto.subtle.digest('SHA-256',buffer)
    const hex=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
    if(buffer.byteLength!==file.bytes || hex!==file.sha256)throw Error(name)
    return buffer
  }
  const [gltf,bin,pcm]=await Promise.all([
    bytes('attack.glb').then(b=>new GLTFLoader().parseAsync(b,'')),
    bytes('shards.bin'),bytes('sound.f32').then(b=>new Float32Array(b)).catch(()=>null)
  ])
  const audio=duelAudio(pcm,metadata.audio)
  const stage=new T.Group(), queen=new T.Group(), shards=new T.Group()
  const prepared=new T.Group()
  stage.name='Queen × Knight'
  shards.name='Shards'
  const {dust,update:particles,dispose:disposeDust}=makeDust()
  const root=gltf.scene, chair=root.getObjectByName('ThroneMesh') as T.Mesh
  const clip=gltf.animations[0]
  if(!chair || clip?.tracks.length!==195)throw Error('Thiếu đòn Hậu')
  queen.scale.setScalar(1000*queenFactor)
  queen.add(root)
  root.traverse(m=>{
    if(!(m instanceof T.Mesh))return
    m.castShadow=m.receiveShadow=true
    m.frustumCulled=false
  })
  const mixer=new T.AnimationMixer(root)
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1).play()
  action.clampWhenFinished=true
  const sample=(frame:number)=>{
    action.paused=false
    mixer.setTime(Math.fround(frame/30))
    queen.updateMatrixWorld(true)
  }
  const system=await ShatterSystem.create({scene:prepared,center:new V(),rotation:new T.Quaternion()})
  const parts=readCells(cells,bin)
  // Both vertex buffers, pivots and the convex shapes must use the same scale.
  for(const part of parts){
    part.pivot.multiplyScalar(knightScale)
    for(const geometry of [part.skin,part.cut]){
      const a=geometry.attributes.position
      for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*knightScale,a.getY(i)*knightScale,a.getZ(i)*knightScale)
    }
  }
  system.prepare(parts)
  const pawnParts=targets.p ? sweptParts(targets.p) : null
  if(pawnParts)system.prepare(pawnParts)
  const core=freshStone()
  // Sample the shared animation once at the physics rate, then offset the
  // two paths to each subframe contact. Do not replay the mixer 505 times
  // for every possible orientation at load or on the first capture.
  const variants=Object.values(metadata.options).flat()
  const markers=[far,...variants,...Object.values(throneContacts)].map(c=>c.impactFrame)
  const firstHit=Math.min(...markers), lastHit=Math.max(...markers)
  const steps=Math.round(system.hz*system.lifetime)
  const bindings=[
    {node:chair,shapes:seat},
    {node:root.getObjectByName('Root')!,shapes:[{cylinder:scaled([33,15]),offset:scaled([0,33,0])}]}
  ]
  const tracks=Array.from({length:steps+2+Math.ceil((lastHit-firstHit)*system.hz/30)},(_,i)=>{
    sample(firstHit+i*30/system.hz)
    return bindings.map(({node})=>({position:node.getWorldPosition(new V()),
      rotation:node.getWorldQuaternion(new T.Quaternion())}))
  })
  function prepareHit(contact:Contact,heading:number){
    const offset=new V().fromArray(contact.seatOffset ?? [0,0,0])
    const shift=(contact.impactFrame-firstHit)*system.hz/30
    const paths=bindings.map(({shapes},k)=>({shapes,frames:Array.from({length:steps+1},(_,i)=>{
      const t=i+shift, j=Math.floor(t)
      const a=tracks[j][k], b=tracks[j+1][k]
      return {position:a.position.clone().lerp(b.position,t-j).add(offset),
        rotation:a.rotation.clone().slerp(b.rotation,t-j)}
    })}))
    const point=new V().fromArray(contact.impactPoint)
    const dir=new V().fromArray(contact.impactDir)
    const yaw=T.MathUtils.degToRad(heading)
    const bind=new V().fromArray(contact.bindOffset)
    const pose=new T.Matrix4().makeRotationY(yaw).setPosition(
      bind.clone().applyAxisAngle(new V(0,1,0),yaw).add(new V(0,0,contact.attackReach)))
    return {contact,offset,paths,point,dir,yaw,bind,pose}
  }
  // Sweep the two chair sections separately from the body. Sample before
  // parenting to the metre-based board, so these volumes can serve every yaw.
  const sweep:OBB[]=[]
  for(let i=38;i<=308;i++){
    sample(i/2)
    const rotation=chair.getWorldQuaternion(new T.Quaternion())
    for(const {offset,box} of seat){
      const mid=new V().fromArray(offset).applyQuaternion(rotation).add(chair.getWorldPosition(new V()))
      sweep.push(new OBB(mid,new V().fromArray(box).addScalar(1.5),
        new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(rotation))))
    }
    const body=root.getObjectByName('Root')!.getWorldPosition(new V())
    sweep.push(new OBB(body.add(new V(0,44*queenFactor,0)),new V(21,44,21).multiplyScalar(queenFactor)))
  }
  const fracture=new T.MeshStandardMaterial({roughness:.98,side:T.DoubleSide})
  stage.scale.setScalar(.001)
  stage.add(queen,shards,dust)
  const rig=knight
  const defender=new T.Group()
  defender.name='DefendingPawn'
  let victim=rig.model

  function dress(q:T.Object3D,n:T.Object3D,stone=false){
    chair.material=(q.children[1] as T.Mesh).material
    root.traverse(m=>{if(m instanceof T.SkinnedMesh)m.material=(q.children[0] as T.Mesh).material})
    victim=stone ? defender : rig.model
    if(stone)defender.add(n.children[0].clone())
    else rig.mount(n as T.Group)
    victim.scale.setScalar(1000)
    victim.visible=true
    stage.add(victim)
  }
  function clear(){
    audio.reset()
    system.clear()
    victim.removeFromParent()
    defender.clear()
    victim.scale.setScalar(1)
    victim.visible=true
    stage.removeFromParent()
  }
  // Use the same canvas colour space and shadow pass as the game. An
  // offscreen linear target would compile a different shader at first hit.
  // Keep one reference to the transparent shader between captures. Three
  // releases it when the last faded material is disposed.
  const pawn=pieces.create('p','b').children[0] as T.Mesh
  const faded=(pawn.material as T.MeshStandardMaterial).clone()
  faded.transparent=true
  faded.depthWrite=false
  faded.opacity=.5
  pawn.material=faded
  function warm(scene:T.Scene,gl:T.WebGLRenderer) {
    const {contact,paths,pose,point,dir}=prepareHit(far,far.knightYaw)
    const camera=new T.PerspectiveCamera(40,1,.01,1)
    camera.position.set(.1,.18,.32)
    camera.lookAt(0,.04,0)
    const n=pieces.create('n','w')
    try {
      stage.name='Warmup'
      scene.add(stage,pawn)
      dress(pieces.create('q','b'),n)
      sample(contact.impactFrame)
      system.strike({root:prepared,parts,surface:(n.children[0] as T.Mesh).material,fracture,pose},point,dir,1,paths)
      shards.add(...prepared.children)
      // Exercise the first burst of simultaneous hull contacts before the
      // first capture, including the broad phase for a neighbouring piece.
      system.floor!.setHalfExtents(new V(halfBoard*1000,3,halfBoard*1000))
      system.world!.createCollider(RAPIER.ColliderDesc.cuboid(17,29.5,11.8).setTranslation(-49,29.5,119))
      system.update(.2)
      particles(.01,point,dir,fracture.color)
      gl.shadowMap.needsUpdate=true
      // Initialise the lighting state before the first shadow pass so that
      // depth programs for the UV-bearing fragments are also warmed.
      gl.compile(shards,camera,scene)
      gl.render(scene,camera)
    }finally{
      clear()
      pawn.removeFromParent()
      stage.name='Queen × Knight'
      gl.clear()
    }
  }

  function play(tx:Transaction,scene:T.Scene,camera:Camera,group:T.Group,contacts:T.Group) {
    const stone=tx.move.captured==='p'
    const plan=planDuel(tx,stone?throneContacts.far.attackReach:far.attackReach)
    const selected=stone ? throneContacts[plan.kind]
      : closestContact(metadata.options[plan.kind],plan.defending-plan.yaw)
    const heading='targetYaw' in selected ? selected.targetYaw : selected.knightYaw
    const {contact,offset:seatOrigin,paths,point,dir,yaw,bind,pose}=prepareHit(selected,heading)
    const interior=stone ? core : fracture
    stage.name=stone ? 'Queen × Pawn' : 'Queen × Knight'
    const adjacent=plan.kind!=='far'
    // A neighbour starts at the last seated pose. Turn and rise in place
    // during the first seven frames, skipping the entire approach cue.
    const rise=19+delay
    const first=adjacent ? rise-7 : 0
    const lead=adjacent ? 0 : prepare
    const timeAt=(frame:number)=>lead+(frame-first)/30
    const marker=contact.impactFrame+delay
    const syncOffset=contact.impactFrame-far.impactFrame
    const end=230+delay
    const duration=timeAt(end+syncOffset)
    const [approach,arrival]=slides
    const arrived=timeAt(arrival.to+syncOffset)
    const piece=(id:string)=>group.children.find(o=>o.userData.id===id)!
    const base=(square:string)=>contacts.children.find(o=>o.userData.at===square)!
    const q=piece(plan.queen.id), n=piece(plan.victim.id)
    const qFoot=base(tx.move.from), nFoot=base(tx.move.to)
    const rest=(n.children[0] as T.Mesh).position
    const seated=(q.children[0] as T.Mesh).position.clone().multiplyScalar(1000)
    const surface=(n.children[0] as T.Mesh).material
    interior.color.set(plan.victim.color==='w'?0xffe4be:0xc36451)
    stage.rotation.y=plan.yaw
    stage.position.copy(plan.attacker)
    scene.add(stage)
    dress(q,n,stone)
    q.visible=n.visible=false
    victim.position.set(0,0,contact.attackReach)
    victim.rotation.y=yaw
    if(!stone)rig.brace(1,bind.clone().multiplyScalar(.001))
    stage.updateMatrixWorld(true)
    const bounds=new T.Box3().setFromObject(victim,true)
    const local=(p:T.Vector3)=>stage.worldToLocal(p.clone())
    system.board.center=local(new V(0,-.003,0))
    system.board.edge=stone ? halfBoard*1000 : 0
    system.board.rotation=stage.quaternion.clone().invert()
    const windows=new Map<T.Object3D,[number,number]>()
    const others=plan.others.map(({man,from,initial,final,shift})=>{
      const node=piece(man.id), foot=base(man.square)
      const angle=shift?.yaw ?? initial
      const offset=shift?.offset ?? new V()
      node.position.copy(from).add(offset)
      node.rotation.y=angle
      const box=new T.Box3()
      for(const child of node.children){
        child.updateMatrix()
        const geometry=(child as T.Mesh).geometry
        if(!geometry.boundingBox)geometry.computeBoundingBox()
        box.union(geometry.boundingBox!.clone().applyMatrix4(child.matrix))
      }
      const half=box.getSize(new V()).multiplyScalar(500)
      const mid=local(node.localToWorld(box.getCenter(new V())))
      const orientation=new T.Matrix4().makeRotationY(angle-plan.yaw)
      const obb=new OBB(mid.clone().sub(seatOrigin),half,new T.Matrix3().setFromMatrix4(orientation))
      const first=sweep.findIndex(b=>b.intersectsOBB(obb))
      if(first!==-1){
        const last=sweep.findLastIndex(b=>b.intersectsOBB(obb))
        // Three volumes per half-frame. Keep the space open across the
        // wind-up and return, including the gap between two passes.
        const time=(idx:number)=>timeAt(rise+Math.floor(idx/3)/2)
        windows.set(node,[time(first)-.08,time(last)+.08])
      }
      return {node,foot,from,offset,initial,angle,final,mid,half,orientation}
    })
    // Prepare the initial Rapier state off-board. Do not step the simulation
    // or display the fragments until the clock crosses Impact.
    system.strike({root:prepared,parts:stone?pawnParts!:parts,surface,fracture:interior,pose},
      point,dir,contact.force,paths)
    system.floor!.setHalfExtents(new V(halfBoard*1000,3,halfBoard*1000))
    for(const {mid,half,orientation} of others){
      if(mid.distanceTo(victim.position)>180)continue
      system.world!.createCollider(RAPIER.ColliderDesc.cuboid(half.x,half.y,half.z)
        .setTranslation(mid.x,mid.y,mid.z).setRotation(new T.Quaternion().setFromRotationMatrix(orientation))
        .setFriction(.7).setRestitution(.1))
    }
    const shot=createShot({camera,start:plan.start,attacker:plan.attacker,target:plan.target,
      point:stage.localToWorld(point.clone()),bounds,pieces:others.map(o=>o.node),
      obstructing:new Set(windows.keys()),windows,visibility:selected.visibility,
      framing:'framing' in selected ? selected.framing : undefined,
      impactTime:timeAt(marker),approachTime:adjacent ? .4 : timeAt(approach.to)})
    let struck=false
    function animate(frame:number) {
      const entering=frame<=rise
      // Keep the original slide back to the target in sample sync with the
      // impact WAV. Match F154 -> F54 -> F19 before replaying the sit-down.
      const soundFrame=frame-syncOffset
      let key=frame-delay
      if(entering)key=adjacent ? 14+5*(frame-first)/(rise-first) : 19*frame/rise
      if(key>154)key=soundFrame<=arrival.from
        ? 54-35*(key-154)/(arrival.from+syncOffset-delay-154)
        : Math.max(0,19*(arrival.to-soundFrame)/26)
      queen.position.copy(seatOrigin)
      queen.rotation.y=0
      sample(key)
      let z=0
      if(key<=19){
        const weight=entering ? (adjacent ? 1 : 1-travel(frame,approach)) : travel(soundFrame,arrival)
        z=weight*(entering?-plan.advance:contact.attackReach)
        const rotation=entering?turn(plan.initial,plan.yaw,smoothstep(frame,first,adjacent?rise:24))
          :turn(plan.yaw,plan.final,smoothstep(soundFrame,arrival.to+2,end))
        // Read the baked translation before yawing the group. Rotating it
        // twice makes the throne swing backwards during a diagonal turn.
        queen.position.set(0,0,0)
        const pivot=local(chair.getWorldPosition(new V()))
        queen.rotation.y=rotation-plan.yaw
        queen.position.copy(seated).multiplyScalar(adjacent?1:weight).sub(pivot).applyQuaternion(queen.quaternion)
        queen.position.z+=z
      }
      qFoot.position.copy(stage.localToWorld(new V(0,0,z))).y=.0001
      return qFoot.position
    }
    function update(seconds:number,settings:Playback,paused:boolean) {
      const frame=first+Math.max(0,(seconds-lead)*30)
      const enter=smoothstep(seconds,0,prepare), leave=smoothstep(seconds,arrived,arrived+.16)
      const face=smoothstep(seconds,arrived+.16,duration)
      for(const {node,from,initial,final,angle,offset,foot} of others){
        node.position.copy(from).addScaledVector(offset,enter-leave)
        node.rotation.y=turn(turn(initial,angle,enter),final,face)
        foot.position.copy(node.position).y=.0001
      }
      if(!struck){
        const w=adjacent ? smoothstep(frame,first,rise) : smoothstep(frame,3,38)
        victim.rotation.y=turn(plan.defending-plan.yaw,yaw,w)
        if(!stone)rig.brace(w,rest.clone().lerp(bind.clone().multiplyScalar(.001),w))
        if(frame>=marker){
          animate(marker)
          victim.visible=false
          shards.add(...prepared.children)
          struck=true
        }
      }
      const age=(frame-marker)/30
      if(struck)system.update(age)
      nFoot.visible=!struck
      particles(age,point,dir,interior.color)
      const current=animate(frame)
      const view=shot.update(seconds,duration,settings.cinematic,current)
      for(const {node,foot} of others)foot.visible=shot.shadow(node)
      if(paused || (adjacent && frame<marker-9))audio.stop()
      else {
        // Move the far cue cursor only in silence between approach and hit.
        const correction=syncOffset*smoothstep(frame,approach.to+12,marker-20)
        audio.sync(adjacent ? (frame-syncOffset)/30 : seconds-lead-correction/30,settings)
      }
      return view
    }
    function stop(){
      const view=shot.restore()
      clear()
      q.visible=n.visible=true
      return view
    }
    return {update,stop,shot,duration,attack:'throne' as const}
  }
  function dispose(){
    clear()
    for(const part of [...parts,...(pawnParts??[])]){part.skin.dispose();part.cut.dispose()}
    const skeletons=new Set<T.Skeleton>()
    root.traverse(mesh=>{
      if(mesh instanceof T.Mesh)mesh.geometry.dispose()
      if(mesh instanceof T.SkinnedMesh)skeletons.add(mesh.skeleton)
    })
    for(const skeleton of skeletons)skeleton.dispose()
    disposeDust()
    fracture.dispose()
    core.map?.dispose()
    core.dispose()
    faded.dispose()
    audio.dispose()
  }
  return {play,clear,warm,audio,dispose}
}
