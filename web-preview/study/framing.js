import {Vector3, Raycaster, MathUtils} from 'three'

const up = new Vector3(0,1,0)
const ease = (v,a,b) => MathUtils.smoothstep(v,a,b)

export class DynamicFramingCamera {
  constructor(attacker, target, impactTime, side, {camera, orbit, point, pieces, bounds, obstructing=new Set()}) {
    Object.assign(this,{camera,orbit,point,pieces,impactTime})
    this.obstructing = obstructing
    this.samples = [point]
    if (bounds) {
      for (const x of [0,.5,1]) for (const y of [0,.25,.5,.75,1]) for (const z of [0,1])
        this.samples.push(bounds.min.clone()
          .add(bounds.max.clone().sub(bounds.min).multiply(new Vector3(x,y,z))))
    }
    this.start = camera.position.clone()
    this.focus = orbit.target.clone()
    this.zoom = camera.zoom
    this.center = attacker.clone().lerp(target,.5)
    this.center.y = point.y
    const axis = target.clone().sub(attacker).setY(0).normalize()
    const offset = this.start.clone().sub(attacker)
    const sign = Math.sign(axis.clone().cross(offset).y) || side
    const candidate = (angle,elevation) => {
      const dir = axis.clone().applyAxisAngle(up,MathUtils.degToRad(angle))
      dir.y = Math.tan(MathUtils.degToRad(elevation))
      const distance = Math.max(280,attacker.distanceTo(target)*2.7,300/camera.aspect)
      const pos = dir.normalize().multiplyScalar(distance).add(this.center)
      return {angle,elevation,pos,blocked:this.hits(pos)}
    }
    const views = [35,50,65].flatMap((a,i)=>[sign,-sign].map(s=>candidate(a*s,28+i*7)))
    const allowed = views.filter(v=>Math.sign(v.angle)===sign)
    const best = list => list.sort((a,b)=>a.blocked.length-b.blocked.length)[0]
    this.shot = best(allowed)
    const quadrants=new Set(pieces.map(p=>{
      const delta=p.getWorldPosition(new Vector3()).sub(target)
      return [Math.sign(delta.dot(axis)),Math.sign(delta.cross(axis).y)].join()
    }))
    if (this.shot.blocked.length>2 || quadrants.size>=4) {
      this.shot = best([50,55,60].map(e=>candidate(sign*45,e)))
      if (this.shot.blocked.length) this.shot = null
    }
    this.avoided = allowed.some(v=>v.blocked.length) && !this.shot?.blocked.length
    this.manual = false
  }
  hits(pos) {
    const blocked=new Set()
    const ray=new Raycaster()
    for(const sample of this.samples){
      const dir=sample.clone().sub(pos)
      ray.far=dir.length()
      ray.set(pos,dir.normalize())
      for(const {object} of ray.intersectObjects(this.pieces,false)){
        if(!this.obstructing.has(object))blocked.add(object)
      }
    }
    return [...blocked]
  }
  update(time,end,enabled) {
    const blend = ease(time,0,.45)*(1-ease(time,end-.45,end))
    const {camera,orbit,shot} = this
    if (!this.manual && shot && enabled) {
      camera.position.lerpVectors(this.start,shot.pos,blend)
      camera.zoom = MathUtils.lerp(this.zoom,1,blend)
      const track = .17*ease(time,this.impactTime-.5,this.impactTime)
      orbit.target.lerpVectors(this.focus,this.center.clone().lerp(this.point,track),blend)
    }
    const blocked = enabled && !this.manual && shot ? this.hits(camera.position) : []
    for (const o of this.pieces) {
      const hidden = this.obstructing.has(o)
      const active = hidden || (blocked.includes(o) && blend>.01)
      if (active !== o.userData.active) {
        Object.assign(o.userData,{active,from:o.material.opacity,since:hidden || o.userData.active===undefined ? 0 : time})
      }
      const fade = ease(time-o.userData.since,0,.15)
      o.material.opacity = MathUtils.lerp(o.userData.from,hidden ? 0 : active ? .21 : 1,fade)
      o.material.opacity = MathUtils.lerp(1,o.material.opacity,ease(end-time,0,.15))
      o.visible = o.material.opacity>0
      o.castShadow = o.material.opacity===1
      o.material.depthWrite = o.material.opacity===1
    }
    camera.updateProjectionMatrix()
    orbit.update()
  }
  restoreCamera() {
    this.camera.position.copy(this.start)
    this.camera.zoom=this.zoom
    this.orbit.target.copy(this.focus)
    this.camera.updateProjectionMatrix()
    this.orbit.update()
  }
  restore() {
    this.restoreCamera()
    for (const o of this.pieces) {
      o.castShadow=o.visible=true
      o.material.opacity=1
      o.material.depthWrite=true
      delete o.userData.active
    }
  }
}
