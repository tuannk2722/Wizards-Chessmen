import { Box3, MathUtils, Mesh, OrthographicCamera, PerspectiveCamera, Raycaster, Spherical,
  Vector3, type Material, type Object3D } from 'three'
import { cell } from './dimensions.ts'

type View = PerspectiveCamera | OrthographicCamera
// Blender samples, in the same local millimetres as the shatter pose.
export type Visibility = {
  probes:readonly (readonly number[])[]
  views:number[][]
}
type Setup = {
  camera:View
  start?:Vector3
  attacker:Vector3
  target:Vector3
  point:Vector3
  bounds:Box3
  pieces:Object3D[]
  obstructing:Set<Object3D>
  windows?:Map<Object3D,[number,number]>
  impactTime:number
  approachTime?:number
  framing?:{height:number,distance:number}
  visibility?:Visibility
  flight?:{top:number,apexTime:number}
}
const up=new Vector3(0,1,0)
const {degToRad,lerp,smoothstep,clamp}=MathUtils
const fov=36
const slope=Math.tan(degToRad(fov/2))

// Pieces on the board share materials, even across different instances of the
// same side. Only the layers of a particular blocker may become translucent.
function blocker(piece:Object3D) {
  const layers:{mesh:Mesh,original:Material|Material[],copies:Material[],shadow:boolean}[]=[]
  const visible=piece.visible
  piece.traverse(mesh=>{
    if (!(mesh instanceof Mesh)) return
    const original=mesh.material
    const copies=(Array.isArray(original)?original:[original]).map(m=>{
      const copy=m.clone()
      copy.transparent=true
      copy.depthWrite=false
      return copy
    })
    layers.push({mesh,original,copies,shadow:mesh.castShadow})
  })
  function apply(opacity:number) {
    piece.visible=visible && opacity>0
    for (const {mesh,original,copies,shadow} of layers) {
      mesh.castShadow=shadow && opacity===1
      mesh.material=opacity===1 ? original : Array.isArray(original) ? copies : copies[0]
      for (const m of copies) m.opacity=opacity
    }
  }
  return {
    apply,
    dispose(){
      apply(1)
      for (const {copies} of layers) for (const m of copies) m.dispose()
    },
  }
}

// Resolve the board once per transaction. A piece that moves out of the
// sweep can still block the wind-up or the follow-through.
function sightLines({pieces,obstructing,windows,bounds,point,target,attacker,impactTime,visibility,flight}:Setup) {
  const roots=pieces.filter(p=>p.visible && (!obstructing.has(p)||windows?.has(p))).map(piece=>{
    piece.updateWorldMatrix(true,true)
    return {piece,box:new Box3().setFromObject(piece),window:windows?.get(piece)}
  })
  const samples=[point]
  for (const x of [0,.5,1]) for (const y of [0,.25,.5,.75,1]) for (const z of [0,1])
    samples.push(new Vector3(
      lerp(bounds.min.x,bounds.max.x,x),lerp(bounds.min.y,bounds.max.y,y),
      lerp(bounds.min.z,bounds.max.z,z)))
  const yaw=Math.atan2(target.x-attacker.x,target.z-attacker.z)
  const queen=[.025,.055,.09].map(y=>attacker.clone().setY(y))
  const stages=(visibility?.probes ?? []).map(([dt,x,y,z])=>{
    const edge=new Vector3(x,y,z).multiplyScalar(.001).applyAxisAngle(up,yaw).add(attacker)
    return {dt,points:[edge,point,...queen]}
  })
  stages.push({dt:0,points:samples})
  if(flight){
    stages.push({dt:-21,points:[attacker,attacker.clone().setY(point.y)]})
    stages.push({dt:(flight.apexTime-impactTime)*30,points:[target.clone().setY(flight.top),
      target.clone().setY(flight.top-point.y),point]})
  }
  const ray=new Raycaster()
  const dir=new Vector3()
  function hits(offset:Vector3,center:Vector3) {
    const blocked=new Set<Object3D>()
    const intersection=new Vector3()
    for(const {dt,points} of stages){
      const eye=center.clone().lerp(point,.17*smoothstep(dt,-15,0)).add(offset)
      const time=impactTime+dt/30
      for (const {piece,box,window} of roots) {
        if(blocked.has(piece) || (window && time>=window[0] && time<=window[1]))continue
        if (box.distanceToPoint(eye)<.01 || points.some(sample=>{
          ray.far=dir.subVectors(sample,eye).length()
          ray.set(eye,dir.normalize())
          return ray.ray.intersectBox(box,intersection) && intersection.distanceTo(eye)<ray.far
            && ray.intersectObject(piece,true).length>0
        })) blocked.add(piece)
      }
    }
    return blocked
  }
  const quadrants=new Set<number>()
  for (const {piece,window} of roots) {
    if(window && impactTime>=window[0] && impactTime<=window[1])continue
    const {x,z}=piece.getWorldPosition(dir).sub(target)
    if (Math.hypot(x,z)<cell*1.55) quadrants.add((Math.round(Math.atan2(x,z)*2/Math.PI)+4)%4)
  }
  return {hits,surrounded:quadrants.size>=4}
}

// M2's single continuous shot, in board metres and on the presentation clock.
// Never overwrite either player's camera. R3F renders the temporary camera
// returned by update(), including when the player takes over during a pause.
export function createShot(setup:Setup) {
  const {attacker,target,point,bounds,pieces,obstructing,impactTime,start=attacker,approachTime=1.52}=setup
  let board=setup.camera
  const axis=target.clone().sub(attacker).setY(0).normalize()
  const center=attacker.clone().lerp(target,.5).setY(setup.framing?.height ?? point.y)
  const flight=setup.flight
  if(flight)center.y=flight.top/2
  const normal=up.clone().cross(axis)
  const side=Math.sign(normal.dot(board.position.clone().sub(attacker))) || 1
  normal.multiplyScalar(side)
  const {hits,surrounded}=sightLines(setup)
  const aspect=()=>board.projectionMatrix.elements[5]/board.projectionMatrix.elements[0]
  const diameter=bounds.getSize(new Vector3()).y
  const distance=()=>Math.max(setup.framing?.distance ?? .28,diameter*3.25,attacker.distanceTo(target)*3,.3/aspect(),
    flight ? flight.top*2.2 : 0)
  const initial=new Spherical().setFromVector3(board.getWorldDirection(new Vector3()).negate())
  function candidate([angle,elevation,...metrics]:number[]) {
    const direction=axis.clone().applyAxisAngle(up,degToRad(angle))
    direction.y=Math.tan(degToRad(elevation))
    const offset=direction.normalize().multiplyScalar(distance())
    const orbit=new Spherical().setFromVector3(offset)
    const d=orbit.theta-initial.theta
    const arc=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))
    // 49 rays on each of two discs at -1, -.35 and -.01 frames. Reward
    // seeing BOTH surfaces, then the silhouettes and the full chair swing.
    const [e1,e2,e3,h1,h2,h3,queen,knight,lift,follow]=metrics
    const contact=metrics.length ? .2*Math.min(e1,h1)+.3*Math.min(e2,h2)+.5*Math.min(e3,h3) : 0
    const score=metrics.length ? contact*2+.16*queen+.1*knight+.07*(lift+follow)
      -.45*Math.abs(elevation-36)-2.5*arc-(Math.min(e3,h3)===0 ? 12 : 0)
      : flight ? -Math.abs(elevation-30)-5*arc : -elevation
    return {angle,elevation,offset,orbit,arc,score,contact}
  }
  const views=setup.visibility?.views ?? (flight
    ? [28,32,38,50,55,60].flatMap(e=>[65,90,115].map(a=>[side*a,e]))
    : [28,32,36,42,50,55,60].map(e=>[side*35,e]))
  const options=views.filter(([a])=>a*side>0).map(candidate).sort((a,b)=>b.score-a.score)
  function best(list:typeof options){
    // Test the strongest angles first. Once clear, no lower ranked view
    // can improve it. Count a whole layered piece only once.
    let choice
    for(const option of list){
      const blocked=hits(option.offset,center)
      const score=option.score-100*blocked.size
      if(!choice || score>choice.score)choice={...option,blocked,score}
      if(!blocked.size)break
    }
    return choice!
  }
  let shot=best(options.filter(o=>o.elevation<50))
  if(surrounded || shot.blocked.size>2 || (setup.visibility && shot.contact<12)){
    const high=best(options.filter(o=>o.elevation>=50))
    if(surrounded || shot.blocked.size>2 || (!high.blocked.size && high.score>shot.score))shot=high
  }
  const safe=shot.elevation<50 || !shot.blocked.size
  const overhead=normal.dot(board.getWorldDirection(new Vector3()))>1e-7
  const travel=Math.hypot(shot.arc,shot.orbit.phi-initial.phi)
  const settle=Math.min(impactTime-.55,Math.max(approachTime+.1,travel*(overhead?.8:.65)))
  const retreat=Math.max(.9,settle)
  const view=Object.assign(new PerspectiveCamera(fov,aspect(),.01,4),{manual:true})
  const focus=new Vector3()
  const orbit=new Spherical()
  let released=false,manual=false,active=false,zoom=1
  const layers=new Map<Object3D,ReturnType<typeof blocker>>()
  const faded=new Set<Object3D>()

  function renderOrbit(){
    view.position.setFromSpherical(orbit).add(focus)
    view.lookAt(focus)
    view.updateMatrixWorld()
  }
  function frame(time:number,blend:number,approaching?:Vector3) {
    const direction=board.getWorldDirection(new Vector3()).negate()
    const initial=new Spherical().setFromVector3(direction)
    // Navigation always points at the middle file and rank, with a vertical
    // offset for the orthographic presets.
    const radius=Math.sin(initial.phi)<1e-6 ? board.position.length()
      : Math.hypot(board.position.x,board.position.z)/Math.sin(initial.phi)
    const startFocus=board.position.clone().addScaledVector(direction,-radius)
    const angle=shot.orbit.theta-initial.theta
    // From overhead, orient the board first so tilting down cannot carry the
    // eye across the attack line on the way into or out of the close-up.
    orbit.theta=initial.theta+Math.atan2(Math.sin(angle),Math.cos(angle))*blend
    orbit.phi=lerp(initial.phi,shot.orbit.phi,overhead?smoothstep(blend,.45,1):blend)
    orbit.radius=lerp(radius,distance(),blend)
    const track=.17*smoothstep(time,impactTime-.5,impactTime)
    focus.lerpVectors(startFocus,center.clone().lerp(point,track),blend)
    const sideDistance=normal.dot(direction.setFromSpherical(orbit).add(focus).sub(attacker))
    if (sideDistance<0) focus.addScaledVector(normal,-sideDistance)
    renderOrbit()
    const p=board.projectionMatrix.elements
    const flat=board instanceof OrthographicCamera
    let height=lerp((flat?1:radius)/p[5],slope*distance(),blend)
    // A diagonal can span almost 700 mm. Widen the moving frame only while
    // the sliding queen is still far from the measured combat position.
    if (blend<1) {
      const queen=approaching ?? start.clone().lerp(attacker,smoothstep(time,.21,approachTime))
      const needed=Math.max(...[queen,target].map(pos=>{
        const local=pos.clone().setY(.047).applyMatrix4(view.matrixWorldInverse)
        const depth=Math.max(.05,lerp(orbit.radius,-local.z,flat?blend:1))
        return Math.max((Math.abs(local.x)+.04)/aspect(),Math.abs(local.y)+.056)*orbit.radius/depth
      }))
      height=lerp(height,Math.max(height,needed),smoothstep(blend,0,.05)*(1-smoothstep(blend,.97,1)))
    }
    view.aspect=aspect()
    view.zoom=orbit.radius*slope/height
    view.updateProjectionMatrix()
    const m=view.projectionMatrix.elements
    if (flat) {
      // Interpolate homogeneous depth at a common scale on the focus plane.
      // This avoids a cut from the overhead projection into perspective.
      m[10]=lerp(orbit.radius*p[10],m[10],blend)
      m[11]=-blend
      m[14]=lerp(orbit.radius*p[14],m[14],blend)
      m[15]=orbit.radius*(1-blend)
    } else m[9]=p[9]*(1-blend)
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
  }

  function update(time:number,duration:number,enabled:boolean,approaching?:Vector3) {
    const blend=smoothstep(time,0,settle)*(1-smoothstep(time,duration-retreat,duration))
    active=enabled && !released && safe && (manual || blend>0)
    if (active && !manual) frame(time,blend,approaching)
    const fade=smoothstep(time,0,.15)*smoothstep(duration-time,0,.15)
    faded.clear()
    for (const piece of pieces) {
      const hidden=obstructing.has(piece)
      const blocked=active && !manual && shot.blocked.has(piece)
      const window=setup.windows?.get(piece)
      const hide=window ? smoothstep(time-window[0],-.15,0)*smoothstep(window[1]-time,-.15,0) : fade
      const opacity=1-Math.max(hidden ? hide : 0,blocked ? fade*.79 : 0)
      if (opacity<1) {
        if (!layers.has(piece)) layers.set(piece,blocker(piece))
        faded.add(piece)
      }
      layers.get(piece)?.apply(opacity)
    }
    return active?view:board
  }
  return {
    update,
    angle:shot.angle,elevation:shot.elevation,
    shadow:(piece:Object3D)=>!faded.has(piece),
    resize(camera:View){
      board=camera
      if (manual) {
        const m=view.projectionMatrix.elements
        view.aspect=aspect()
        m[0]=m[5]/view.aspect
        view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
      }
    },
    release(camera:View){board=camera;released=true;active=false},
    drag(dx:number,dy:number){
      if (!active) return false
      manual=true
      orbit.theta-=degToRad(.2*dx)
      orbit.phi=clamp(orbit.phi-degToRad(.15*dy),degToRad(.01),degToRad(85))
      renderOrbit()
      return true
    },
    zoom(factor:number){
      if (!active) return false
      manual=true
      const next=clamp(zoom*factor,.65,2.8)
      const m=view.projectionMatrix.elements
      m[0]*=next/zoom
      m[5]*=next/zoom
      view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
      zoom=next
      return true
    },
    restore(){
      active=false
      for (const layer of layers.values()) layer.dispose()
      layers.clear()
      faded.clear()
      return board
    },
  }
}
