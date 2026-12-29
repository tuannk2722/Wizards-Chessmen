import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import type { Models } from './models'
import type { Color, Man, Position, Square, Transaction } from './match'
import { cycle, dragAngles, perspectiveFit, jumpFit, presets, type CameraView, type View } from './view'
import { center, squareAt, label, marker, contactShadow, type Mark } from './marks'
import { cell, boardScale } from './dimensions'
import { facing, planMotion } from './motion'
import { pawnSlide } from './pawnPath'
import type { Playback } from './duelAudio'
import { shadowCache } from './shadowCache'

type Props = {
  models: Models
  position: Position
  marks: Map<Square, Mark>
  move: Transaction | null
  paused: boolean
  settings: Playback
  report: (error:string)=>void
  done: (move: Transaction) => void
  select: (square: Square | null) => void
  side: Color
  views: Record<Color,CameraView>
  controls: RefObject<((action: View) => void) | null>
  failed: () => void
}
const hor = -Math.PI/2
const boardPlane = new T.Plane(new T.Vector3(0,1,0),0)

type Duel=ReturnType<(Models['pawn']|NonNullable<Models['combat']>)['play']>
type NavigationProps=Props & {
  duel:RefObject<Duel|null>
  group:RefObject<T.Group|null>
  elapsed:RefObject<number>
  flight:ReturnType<typeof planMotion>['flight']
}

function Navigation({ select, marks, controls, group, failed, side, views, position, flight, elapsed, duel }: NavigationProps) {
  const { get, set, gl, invalidate, size } = useThree()
  const overhead=useRef(get().camera as T.OrthographicCamera).current
  const close=useMemo(()=>new T.PerspectiveCamera(40,1,.01,4),[])
  const hover = useRef<T.Mesh>(null)
  const framing=useRef({zoom:1,scale:1})
  useFrame(({camera})=>{
    const {zoom,scale}=framing.current
    if (flight && scale<1) {
      camera.zoom=zoom*(1+(scale-1)*flight.weight(elapsed.current))
      camera.updateProjectionMatrix()
    }
  })
  const v=views[side]
  // ResizeObserver may update the projection between pointerdown and pointerup.
  const gesture = useRef<{x:number,y:number,id:number,yaw:number,elevation:number,moved:boolean}|null>(null)
  const input = useRef({select, marks, failed, position})
  useLayoutEffect(()=>{ input.current = {select, marks, failed, position} })
  useLayoutEffect(()=>{
    gesture.current=null
    gl.domElement.classList.remove('dragging')
    gl.domElement.style.cursor='grab'
  },[v,gl])
  useLayoutEffect(()=>{
    const canvas = gl.domElement
    const ray = new T.Raycaster(), cursor = new T.Vector2()
    const point = new T.Vector3()
    const target = new T.Vector3(0,0,0)
    function update(release=false) {
      const azimuth=T.MathUtils.degToRad(v.yaw)+(side==='w'?0:Math.PI)
      const tilt=T.MathUtils.degToRad(90-v.elevation)
      const preset=presets[v.index]
      const camera=preset.distance ? close : overhead
      if(preset.distance){
        const {width,height}=size
        const fit=perspectiveFit(width,height,azimuth,Math.PI/2-tilt,preset.distance,preset.fill)
        close.zoom=v.zoom
        close.fov=fit.fov
        close.setViewOffset(width,height,0,fit.offset,width,height)
        target.y=0
      } else {
        const span = Math.abs(Math.sin(azimuth))+Math.abs(Math.cos(azimuth))
        const width = .636*boardScale*span
        const height = boardScale*(.631*span*Math.cos(tilt)+.174*Math.sin(tilt))
        overhead.left=-size.width/2
        overhead.right=size.width/2
        overhead.bottom=-size.height/2
        overhead.top=size.height/2
        overhead.zoom = v.zoom*Math.min(size.width/width, size.height/height)
        target.y=-.036*boardScale*Math.sin(tilt)
      }
      camera.position.setFromSphericalCoords(preset.distance ?? 1.5,tilt,azimuth).add(target)
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      framing.current={zoom:camera.zoom,scale:flight && v.zoom<=1 ? jumpFit(camera,flight.endpoints) : 1}
      const shot=duel.current?.shot
      if(release)shot?.release(camera)
      else shot?.resize(camera)
      if(get().camera!==camera) set({camera})
      if (hover.current) { hover.current.visible=false; hover.current.name='' }
      invalidate()
    }
    function zoom(factor:number) {
      if(duel.current?.shot.zoom(factor)){invalidate();return}
      v.zoom=T.MathUtils.clamp(v.zoom*factor,.65,2.8)
      update()
    }
    controls.current=action=>{
      if(action==='cycle') {
        clear()
        cycle(v)
        update(true)
      } else zoom(action==='in'?1.15:1/1.15)
    }
    update()
    function pick(event:PointerEvent) {
      const rect = canvas.getBoundingClientRect()
      cursor.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height)
      ray.setFromCamera(cursor,get().camera)
      const square = ray.ray.intersectPlane(boardPlane,point) && squareAt(point)
      if (!group.current) return square
      const legal = (s:Square) => ['legal','capture'].includes(input.current.marks.get(s) ?? '')
      // At low angles a tall neighbour can obscure the centre of a playable
      // square. Keep that small target accessible, otherwise pick the model.
      if(square && point.distanceToSquared(center(square))<(cell*.2)**2 &&
        (legal(square) || input.current.position.men.some(m=>m.square===square && m.color===side))) return square
      const hit = ray.intersectObjects(group.current.children,true).find(h=>h.object.parent?.visible)
      const struck: Square | undefined = hit?.object.parent?.userData.square
      if (struck && legal(struck)) return struck
      if (square && legal(square)) return square
      return struck ?? square
    }
    function down(e:PointerEvent) {
      if(!e.isPrimary || e.button!==0) return
      canvas.setPointerCapture(e.pointerId)
      gesture.current={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:v.yaw,elevation:v.elevation,moved:false}
    }
    function move(e:PointerEvent) {
      if(!e.isPrimary) return
      const drag=gesture.current
      if(drag) {
        const x=e.clientX-drag.x, y=e.clientY-drag.y
        if(!drag.moved && Math.hypot(x,y)<5) return
        drag.moved=true
        canvas.style.cursor='grabbing'
        canvas.classList.add('dragging')
        if(duel.current?.shot.drag(x,y)){
          drag.x=e.clientX
          drag.y=e.clientY
          invalidate()
          return
        }
        Object.assign(v,dragAngles(drag.yaw,drag.elevation,x,y))
        update()
      } else if(hover.current && !duel.current) {
        const square=pick(e)
        if(square) hover.current.position.copy(center(square)).y=.00035
        if(square!==hover.current.name) {
          hover.current.visible=!!square
          hover.current.name=square??''
          canvas.style.cursor=square?'pointer':'grab'
          invalidate()
        }
      }
    }
    function clear(){
      gesture.current=null
      if(hover.current) {hover.current.visible=false; hover.current.name=''}
      canvas.style.cursor='grab'
      canvas.classList.remove('dragging')
      invalidate()
    }
    function up(e:PointerEvent) {
      const drag=gesture.current
      if(!drag || drag.id!==e.pointerId) return
      const click=!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5
      clear()
      if(click) input.current.select(pick(e))
    }
    function wheel(e:WheelEvent) {
      e.preventDefault()
      zoom(Math.exp(-T.MathUtils.clamp(e.deltaY,-150,150)*.00135))
    }
    const leave=()=>{if(!gesture.current) clear()}
    const lost=()=>input.current.failed()
    canvas.addEventListener('pointerdown',down)
    canvas.addEventListener('pointermove',move)
    canvas.addEventListener('pointerup',up)
    canvas.addEventListener('pointerleave',leave)
    canvas.addEventListener('lostpointercapture',clear)
    canvas.addEventListener('wheel',wheel,{passive:false})
    canvas.addEventListener('webglcontextlost',lost)
    return ()=>{
      controls.current=null
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerup',up)
      canvas.removeEventListener('pointerleave',leave)
      canvas.removeEventListener('lostpointercapture',clear)
      canvas.removeEventListener('wheel',wheel)
      canvas.removeEventListener('webglcontextlost',lost)
    }
  },[gl,get,set,overhead,close,invalidate,size,controls,group,side,v,flight,duel])
  const map=useMemo(()=>marker('hover'),[])
  useEffect(()=>()=>map.dispose(),[map])
  return <mesh ref={hover} visible={false} rotation-x={hor} renderOrder={4}>
    <planeGeometry args={[cell,cell]}/><meshBasicMaterial map={map} transparent depthWrite={false}/>
  </mesh>
}

function Markings({ marks, side }:Pick<Props,'marks'|'side'>) {
  const edge=(side==='w' ? .255 : -.255)*boardScale
  const labels=useMemo(()=>[...'abcdefgh12345678'].map((char,i)=>({
    map:label(char), file:i<8, offset:i<8 ? (i-3.5)*cell : (11.5-i)*cell,
  })),[])
  const maps=useMemo(()=>new Map((['active','check','last','legal','capture'] as Mark[])
    .map(k=>[k,marker(k)])),[])
  useEffect(()=>()=>{labels.forEach(({map})=>map.dispose());maps.forEach(map=>map.dispose())},[labels,maps])
  return <>
    {labels.map(({map,file,offset},i)=><sprite key={i} scale={.015*boardScale} position={file?[offset,.013*boardScale,edge]:[-edge,.013*boardScale,offset]}>
      <spriteMaterial map={map} depthWrite={false} transparent/>
    </sprite>)}
    {[...marks].map(([square,kind])=><mesh key={square} position={center(square).setY(.0002)} rotation-x={hor} renderOrder={2}>
      <planeGeometry args={[cell,cell]}/>
      <meshBasicMaterial transparent map={maps.get(kind)} depthWrite={false}/>
    </mesh>)}
  </>
}

function Figure({ man, models, yaw, jumping }: { man: Man, models: Models, yaw:number, jumping:boolean }) {
  const {type,color,square}=man
  const figure=useMemo(()=>models.create(type,color),[models,type,color])
  const rig=jumping ? models.knight : null
  const model=rig?.model ?? figure
  useLayoutEffect(()=>{
    rig?.mount(figure)
    model.position.copy(center(square))
    model.userData.square=square
    model.userData.id=man.id
    model.visible=true
    model.rotation.y=yaw
  },[model,man,square,yaw,rig,figure])
  return <primitive object={model} dispose={null}/>
}

function Scene(props:Props) {
  const {position,move,done,paused,models}=props
  const group=useRef<T.Group>(null)
  const {gl,invalidate,scene,set,get}=useThree()
  const duel=useRef<Duel|null>(null)
  const fresh=useRef(true)
  const elapsed=useRef(0)
  const shadow=useMemo(()=>contactShadow(),[])
  const light=useRef<T.DirectionalLight>(null)
  const cache=useMemo(shadowCache,[])
  useEffect(()=>()=>cache.dispose(),[cache])
  useEffect(()=>()=>shadow.dispose(),[shadow])
  const current=move?.before ?? position
  const men=current.men
  const contacts=useRef<T.Group>(null)
  const plan=useMemo(()=>move && planMotion(move),[move])
  useLayoutEffect(()=>{
    for(const battle of [models.combat,models.pawn]){
      try{battle?.warm(scene,gl)}
      catch{props.report('Không chuẩn bị được hiệu ứng vỡ.')}
    }
    return ()=>{
      models.dispose()
    }
  },[models,scene,gl])
  useLayoutEffect(()=>{
    elapsed.current=0
    contacts.current?.children.forEach(node=>{
      node.position.copy(center(node.userData.at)).y=.0001
      node.visible=true
    })
    gl.shadowMap.autoUpdate=false
    gl.shadowMap.needsUpdate=true
    invalidate()
    if(move && plan){
      const battle=models.battle(move)
      try{
        if(battle){
          const fight=battle.play(move,scene,get().camera,group.current!,contacts.current!)
          duel.current=fight
          if(fight.attack==='squash')models.stone.prepare({duration:fight.duration,slide:fight.enPassant?pawnSlide:null})
          else models.stone.reset()
        }else models.stone.prepare(plan)
      }catch{
        battle?.clear()
        props.report('Không dựng được cảnh chiến đấu. Đã đồng bộ nước đi.')
        done(move)
      }
    }
    const reset=move && gl.shadowMap.type===T.PCFShadowMap
      ? cache.begin(light.current!,group.current!,move.move.from,gl.domElement) : null
    return ()=>{
      reset?.()
      if(plan && elapsed.current<(duel.current?.duration ?? plan.duration))models.stone.reset()
      if(duel.current){
        const camera=duel.current.stop()
        duel.current=null
        if(get().camera!==camera)set({camera})
      }
    }
  },[move,position,gl,invalidate,models,scene,get,set,cache])
  useLayoutEffect(()=>{
    models.stone.pause(paused)
    if(paused)models.combat?.audio.stop()
    fresh.current=true
    invalidate()
  },[move,paused,invalidate,models])
  useEffect(()=>{
    if(props.settings.muted || !props.settings.volume)models.stone.stop()
    invalidate()
  },[props.settings,invalidate,models])
  useFrame((_,delta)=>{
    if(!move || !plan || !group.current || !contacts.current) return
    const fight=duel.current
    if(fight){
      try{
        const dt=fresh.current ? 0 : Math.min(delta,.12)
        if(!paused){
          if(fight.attack==='squash')elapsed.current=models.stone.advance(elapsed.current,dt,props.settings)
          else if(!fresh.current)elapsed.current+=models.combat!.audio.step(dt,props.settings)*props.settings.speed
        }
        fresh.current=false
        const camera=fight.update(elapsed.current,props.settings,paused)
        if(get().camera!==camera)set({camera})
        gl.shadowMap.needsUpdate=true
        if(elapsed.current>=fight.duration){models.stone.finish();done(move)}
        else if(!paused)invalidate()
      }catch{
        models.combat?.audio.stop()
        models.stone.reset()
        props.report('Cảnh chiến đấu bị gián đoạn. Đã đồng bộ nước đi.')
        done(move)
      }
      return
    }
    if(paused)return
    elapsed.current=models.stone.advance(elapsed.current,fresh.current?0:Math.min(delta,.05),props.settings)
    fresh.current=false
    for (const {man,position,yaw,visible,jump} of plan.sample(elapsed.current)) {
      if (jump) models.knight?.sample(jump.frame,jump.weight)
      const piece=group.current.children.find(c=>c.userData.id===man.id)!
      const contact=contacts.current.children.find(c=>c.userData.at===man.square)!
      piece.visible=visible
      piece.position.copy(position)
      piece.rotation.y=yaw
      contact.visible=visible && position.y<.002
      contact.position.copy(position).y=.0001
    }
    gl.shadowMap.needsUpdate=true
    if(elapsed.current>=plan.duration){models.stone.finish();done(move)}
    else invalidate()
  },-1)
  useFrame(()=>{
    if(move && gl.shadowMap.needsUpdate)cache.update(scene,group.current!)
  })
  return <>
    <primitive object={cache.root} dispose={null}/>
    <hemisphereLight args={[0xf4f8ff,0xb1c7ce,1.56]}/>
    <directionalLight ref={light} position={[-.33,.84,.29]} color={0xfff1df} intensity={2.24}
      castShadow shadow-mapSize={[1536,1536]} shadow-normalBias={.00032} shadow-bias={-.00012}
      shadow-camera-left={-.53} shadow-camera-right={.53} shadow-camera-top={.53} shadow-camera-bottom={-.53}
      shadow-camera-near={.1} shadow-camera-far={2} shadow-radius={3}/>
    <directionalLight position={[.15,.2,-.52]} intensity={1.25} color={0xd6ecff}/>
    <primitive object={models.board} dispose={null}/>
    <group ref={group}>{men.map(man=><Figure key={man.id} man={man} models={models}
      yaw={facing(current,man)} jumping={plan?.route==='jump' && man.square===move?.move.from}/>)}</group>
    <group ref={contacts}>{men.map(man=>
      <mesh key={man.id} rotation-x={hor} userData={{at:man.square}}>
        <planeGeometry args={[.068,.068]}/>
        <meshBasicMaterial transparent depthWrite={false} map={shadow}/>
      </mesh>)}</group>
    <Markings marks={props.marks} side={props.side}/>
    <Navigation {...props} group={group} elapsed={elapsed} duel={duel} flight={plan?.flight ?? null}/>
  </>
}

export default function Board(props:Props) {
  return <Canvas orthographic flat frameloop="demand" dpr={[1,1.5]} shadows="percentage"
    camera={{near:.01,far:4,position:[0,1,1]}} gl={{antialias:true,alpha:true}}>
    <Scene {...props}/>
  </Canvas>
}
