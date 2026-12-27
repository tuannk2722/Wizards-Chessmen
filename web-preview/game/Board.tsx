import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import type { Models } from './models'
import type { Color, Man, Position, Square, Transaction } from './match'
import { cycle, dragAngles, perspectiveFit, presets, type CameraView, type View } from './view'
import { center, squareAt, label, marker, contactShadow, type Mark } from './marks'

type Props = {
  models: Models
  position: Position
  marks: Map<Square, Mark>
  move: Transaction | null
  paused: boolean
  done: (move: Transaction) => void
  select: (square: Square | null) => void
  side: Color
  views: Record<Color,CameraView>
  controls: RefObject<((action: View) => void) | null>
  failed: () => void
}
const hor = -Math.PI/2
const boardPlane = new T.Plane(new T.Vector3(0,1,0),0)

function Navigation({ select, marks, controls, group, failed, side, views, position }: Props & {group: RefObject<T.Group|null>}) {
  const { get, set, gl, invalidate, size } = useThree()
  const overhead=useRef(get().camera as T.OrthographicCamera).current
  const close=useMemo(()=>new T.PerspectiveCamera(40,1,.01,4),[])
  const hover = useRef<T.Mesh>(null)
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
    function update() {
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
        const width = .636*span
        const height = .631*span*Math.cos(tilt)+.174*Math.sin(tilt)
        overhead.left=-size.width/2
        overhead.right=size.width/2
        overhead.bottom=-size.height/2
        overhead.top=size.height/2
        overhead.zoom = v.zoom*Math.min(size.width/width, size.height/height)
        target.y=-.036*Math.sin(tilt)
      }
      camera.position.setFromSphericalCoords(preset.distance ?? 1.5,tilt,azimuth).add(target)
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      if(get().camera!==camera) set({camera})
      if (hover.current) { hover.current.visible=false; hover.current.name='' }
      invalidate()
    }
    function zoom(factor:number) {
      v.zoom=T.MathUtils.clamp(v.zoom*factor,.65,2.8)
      update()
    }
    controls.current=action=>{
      if(action==='cycle') {
        clear()
        cycle(v)
        update()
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
      if(square && point.distanceToSquared(center(square))<.012**2 &&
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
        Object.assign(v,dragAngles(drag.yaw,drag.elevation,x,y))
        canvas.style.cursor='grabbing'
        canvas.classList.add('dragging')
        update()
      } else if(hover.current) {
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
  },[gl,get,set,overhead,close,invalidate,size,controls,group,side,v])
  const map=useMemo(()=>marker('hover'),[])
  return <mesh ref={hover} visible={false} rotation-x={hor} renderOrder={4}>
    <planeGeometry args={[.06,.06]}/><meshBasicMaterial map={map} transparent depthWrite={false}/>
  </mesh>
}

function Markings({ marks, side }:Pick<Props,'marks'|'side'>) {
  const edge=side==='w' ? .255 : -.255
  const labels=useMemo(()=>[...'abcdefgh12345678'].map((char,i)=>({
    map:label(char), file:i<8, offset:i<8 ? (i-3.5)*.06 : (11.5-i)*.06,
  })),[])
  const maps=useMemo(()=>new Map((['active','check','last','legal','capture'] as Mark[])
    .map(k=>[k,marker(k)])),[])
  return <>
    {labels.map(({map,file,offset},i)=><sprite key={i} scale={.015} position={file?[offset,.013,edge]:[-edge,.013,offset]}>
      <spriteMaterial map={map} depthWrite={false} transparent/>
    </sprite>)}
    {[...marks].map(([square,kind])=><mesh key={square} position={center(square).setY(.0002)} rotation-x={hor} renderOrder={2}>
      <planeGeometry args={[.06,.06]}/>
      <meshBasicMaterial transparent map={maps.get(kind)} depthWrite={false}/>
    </mesh>)}
  </>
}

function Figure({ man, models }: { man: Man, models: Models }) {
  const {type,color,square}=man
  const model=useMemo(()=>models.create(type,color),[models,type,color])
  useLayoutEffect(()=>{
    model.position.copy(center(square))
    model.userData.square=square
    model.userData.id=man.id
    model.visible=true
  },[model,man,square])
  return <primitive object={model} rotation-y={color==='w'?Math.PI:0} dispose={null}/>
}

function Scene(props:Props) {
  const {position,move,done,paused,models}=props
  const group=useRef<T.Group>(null)
  const {gl,invalidate}=useThree()
  const elapsed=useRef(0)
  const shadow=useMemo(()=>contactShadow(),[])
  const men=move?.before.men ?? position.men
  useLayoutEffect(()=>{
    elapsed.current=0
    gl.shadowMap.autoUpdate=false
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[move,position,gl,invalidate])
  useEffect(()=>{if(!paused) invalidate()},[paused,invalidate])
  const paths=useMemo(()=>move?.before.men.flatMap(p=>{
    const end=position.men.find(m=>m.id===p.id)
    if(end?.square===p.square) return []
    const start=center(p.square)
    const finish=end && center(end.square)
    // A clear diagonal can still put a sculpture through the corners of adjacent
    // occupied squares. Lift it over the crossing just like a knight.
    const diagonal=finish && finish.x!==start.x && finish.z!==start.z
      ? new T.Line3(start,finish) : null
    const crowded=diagonal && position.men.some(other=>{
      if(other.id===p.id) return false
      const point=center(other.square)
      return diagonal.closestPointToPoint(point,true,new T.Vector3()).distanceTo(point)<.0599
    })
    const castleRook=p.type==='r' && p.square!==move.move.from
    return [{ id:p.id, start, end:finish, jump:!!end && (p.type==='n'||castleRook||crowded) }]
  }),[move,position])
  useFrame((_,delta)=>{
    if(!move || !paths || paused || !group.current) return
    const jump=paths.some(p=>p.jump)
    elapsed.current+=Math.min(delta,.05)
    const t=Math.min(1,elapsed.current/(jump ? .61 : .32))
    const ease=(x:number)=>x*x*(3-2*x)
    for (const path of paths) {
      const piece=group.current.children.find(c=>c.userData.id===path.id)!
      if(!path.end) { piece.visible=false; continue }
      // Lift vertically clear of the tallest adjacent figure before crossing.
      const f=jump?T.MathUtils.clamp((t-.28)/.44,0,1):t
      piece.position.lerpVectors(path.start,path.end,ease(f))
      if(path.jump) piece.position.y=.115*ease(Math.min(1,t/.28,(1-t)/.28))
    }
    gl.shadowMap.needsUpdate=true
    if(t===1) done(move)
    else invalidate()
  })
  return <>
    <hemisphereLight args={[0xf4f8ff,0xb1c7ce,1.56]}/>
    <directionalLight position={[-.33,.84,.29]} color={0xfff1df} intensity={2.24}
      castShadow shadow-mapSize={[1536,1536]} shadow-normalBias={.00032} shadow-bias={-.00012}
      shadow-camera-left={-.43} shadow-camera-right={.43} shadow-camera-top={.43} shadow-camera-bottom={-.43}
      shadow-camera-near={.1} shadow-camera-far={2} shadow-radius={3}/>
    <directionalLight position={[.15,.2,-.52]} intensity={1.25} color={0xd6ecff}/>
    <primitive object={models.board} dispose={null}/>
    <group ref={group}>{men.map(man=><Figure key={man.id} man={man} models={models}/>)}</group>
    {men.map(man=>paths?.some(p=>p.id===man.id)?null:
      <mesh key={man.id} rotation-x={hor} position={center(man.square).setY(.0001)}>
        <planeGeometry args={[.068,.068]}/>
        <meshBasicMaterial transparent depthWrite={false} map={shadow}/>
      </mesh>)}
    <Markings marks={props.marks} side={props.side}/>
    <Navigation {...props} group={group}/>
  </>
}

export default function Board(props:Props) {
  return <Canvas orthographic flat frameloop="demand" dpr={[1,1.5]} shadows="percentage"
    camera={{near:.01,far:4,position:[0,1,1]}} gl={{antialias:true,alpha:true}}>
    <Scene {...props}/>
  </Canvas>
}
