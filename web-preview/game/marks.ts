import * as T from 'three'
import { cell, halfBoard } from './dimensions.ts'
import type { Square } from './match.ts'

export const squares = Array.from({length:64}, (_, i) =>
  ('abcdefgh'[i%8] + (8 - Math.floor(i/8))) as Square)

export function center(square: Square) {
  return new T.Vector3((square.charCodeAt(0)-100.5)*cell, 0, (4.5-Number(square[1]))*cell)
}

export function squareAt(point: T.Vector3) {
  if (Math.abs(point.x) >= halfBoard || Math.abs(point.z) >= halfBoard) return null
  const index=(n:number)=>Math.min(7,Math.floor(n/cell + 4))
  return squares[index(point.x) + index(point.z)*8]
}

function paint(size:number, draw:(c:CanvasRenderingContext2D)=>void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function label(text:string) {
  return paint(64,c=>{
    c.font='bold 50px Georgia'
    c.textAlign='center'
    c.textBaseline='middle'
    c.strokeStyle='#141917'
    c.lineWidth=7
    c.strokeText(text,32,34)
    c.fillStyle='#fff2cb'
    c.fillText(text,32,34)
  })
}

export type Mark = 'last'|'active'|'capture'|'legal'|'check'|'hover'
export function marker(kind: Mark) {
  const color = { last:'#f2ce71', active:'#ffe184', capture:'#ff985c', legal:'#92ffdc', check:'#ff483d', hover:'#ffefc0' }[kind]
  return paint(256,c=>{
    c.translate(128,128)
    c.fillStyle = c.strokeStyle = color
    c.shadowColor = '#0b180d'
    c.shadowBlur = 10
    if (kind==='legal') {
      c.beginPath()
      c.arc(0,0,32,0,2*Math.PI)
      c.fill()
      c.lineWidth = 6
      c.beginPath()
      c.arc(0,0,45,0,2*Math.PI)
      c.stroke()
      return
    }
    c.globalAlpha = kind==='hover' ? .09 : kind==='active' || kind==='check' ? .51 : .24
    c.fillRect(-127,-127,254,254)
    c.globalAlpha = 1
    c.lineWidth = kind==='hover' ? 4 : 8
    if (kind==='capture' || kind==='check') {
      for(let i=0;i<4;i++) {
        c.rotate(Math.PI/2)
        c.fill(new Path2D('M-121 -121H-50L-121 -50Z'))
      }
    } else {
      c.strokeRect(-121,-121,242,242)
      if(kind==='active') for(let i=0;i<4;i++){
        c.rotate(Math.PI/2)
        c.fill(new Path2D('M0 -91L-24 -120H24Z'))
      }
    }
  })
}

export function contactShadow() {
  return paint(128,c=>{
    const g=c.createRadialGradient(64,64,4,64,64,63)
    g.addColorStop(0,'#090e0bc9')
    g.addColorStop(.58,'#0c0e0b72')
    g.addColorStop(1,'#0c0e0b00')
    c.fillStyle=g
    c.fillRect(0,0,128,128)
  })
}
