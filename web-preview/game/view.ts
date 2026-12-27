import type { Color } from './match'

// Angles in degrees, relative to the player. Elevation is measured from the board.
export const presets = [
  { name:'Chính diện', elevation:63 },
  { name:'Cận', elevation:48, distance:1.75, fill:.93 },
  { name:'Cận thấp', elevation:30, distance:.92, fill:.98 },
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

// Frame the stone base and both ranks in perspective. Bounds in metres come
// from the board mesh and the tallest piece (97 mm), independent of the ply.
export function perspectiveFit(width:number,height:number,yaw:number,elevation:number,distance:number,fill:number) {
  const s=Math.sin(elevation), c=Math.cos(elevation)
  const sin=Math.sin(yaw), cos=Math.cos(yaw)
  let halfWidth=0, top=0, bottom=0
  for(const [extent,low,high] of [[.30,-.089,.018],[.24,0,.098]]){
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
