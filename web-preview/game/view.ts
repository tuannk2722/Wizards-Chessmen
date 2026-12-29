import type { Color } from './match'
import type { PerspectiveCamera, OrthographicCamera, Vector3 } from 'three'
import { boardScale, halfBoard } from './dimensions.ts'
import metrics from './motionMetrics.json' with {type:'json'}

declare const ROOM_LEGACY:boolean

// Angles in degrees, relative to the player. Elevation is measured from the board.
export const presets = [
  { name:'Chính diện', elevation:63 },
  { name:'Cận', elevation:48, distance:1.75*boardScale, fill:.91 },
  { name:'Cận thấp', elevation:30, distance:.92*boardScale, fill:.98 },
  { name:'Thẳng đứng', elevation:89.99 },
]
export type View = 'cycle' | 'in' | 'out'
export type CameraView = { index:number, yaw:number, elevation:number, zoom:number }
export function playerViews(): Record<Color,CameraView> {
  const initial=()=>({ index:0, yaw:0, elevation:presets[0].elevation, zoom:1 })
  return {w:initial(), b:initial()}
}

export function cycle(v:CameraView) {
  v.index=(v.index+1)%presets.length
  Object.assign(v,{yaw:0,elevation:presets[v.index].elevation,zoom:1})
}

export function dragAngles(yaw:number,elevation:number,dx:number,dy:number) {
  return {
    yaw: Math.max(-45, Math.min(45, yaw-dx*.2)),
    elevation: Math.max(30, Math.min(89.99, elevation+dy*.15)),
  }
}

// Only pull back for an airborne knight that would leave the normal framing.
// The close camera uses a vertical view offset, so zoom scales about its optical
// centre rather than the viewport centre. The hull includes the animated lance.
export function jumpFit(camera:PerspectiveCamera|OrthographicCamera, endpoints:Vector3[]) {
  const pivot=-camera.projectionMatrix.elements[9]
  let scale=1
  const radius=metrics.jump.radius/1000
  for (const p of endpoints) for(const dx of [-radius,radius]) for(const dz of [-radius,radius]){
    const v=p.clone().set(p.x+dx,metrics.jump.top/1000,p.z+dz).project(camera)
    if (Math.abs(v.x)>.98) scale=Math.min(scale,.98/Math.abs(v.x))
    if (Math.abs(v.y)>.98) scale=Math.min(scale,(Math.sign(v.y)*.98-pivot)/(v.y-pivot))
  }
  return scale
}

// Frame the stone base and both ranks in perspective. Bounds in metres come
// from the board mesh and the tallest piece, independent of the ply.
export function perspectiveFit(width:number,height:number,yaw:number,elevation:number,distance:number,fill:number) {
  const s=Math.sin(elevation), c=Math.cos(elevation)
  const sin=Math.sin(yaw), cos=Math.cos(yaw)
  let halfWidth=0, top=0, bottom=0
  for(const [extent,low,high] of [[.308*boardScale,-.089*boardScale,.018*boardScale],
      [halfBoard,0,typeof ROOM_LEGACY !== 'undefined' && ROOM_LEGACY ? .098 : metrics.height/1000]]){
    for(const x of [-extent,extent]) for(const z of [-extent,extent]) for(const y of [low,high]){
      const along=x*sin+z*cos
      const depth=distance-along*c-y*s
      const vertical=(y*c-along*s)/depth
      halfWidth=Math.max(halfWidth,Math.abs(x*cos-z*sin)/depth)
      top=Math.max(top,vertical)
      bottom=Math.min(bottom,vertical)
    }
  }
  const scale=fill*Math.min(width/(2*halfWidth),height/(top-bottom))
  return { fov:2*Math.atan(height/(2*scale))*180/Math.PI, offset:-(top+bottom)*scale/2 }
}
