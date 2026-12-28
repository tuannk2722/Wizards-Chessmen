import assert from 'node:assert/strict'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { build } from 'vite'
import lock from '../../assets/m33cd.json' with {type:'json'}
import bishopLock from '../../assets/characters/bishop/scale.json' with {type:'json'}
import rookLock from '../../assets/characters/rook/scale.json' with {type:'json'}
import knightLock from '../../assets/characters/knight/scale.json' with {type:'json'}
import { hash } from '../scripts/glb.mjs'
import { Match } from '../game/match.ts'
import { planMotion } from '../game/motion.ts'
import { presets } from '../game/view.ts'
import { cell, knightScale } from '../game/dimensions.ts'

// Browser-only probe. Bundle the actual loader without adding a debug API to the game.
async function measure(T, GLTFLoader, loadPieces, {moves, angles, halfCell, bishopLabel, knightLabel, rookLabel}) {
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true})
  const resolution = 512, span = 128, pitch = span / resolution
  renderer.setSize(resolution, resolution)
  const scene = new T.Scene()
  const key = new T.DirectionalLight(0xfff5dc, 2.6)
  key.position.set(2, 4, 3)
  scene.add(key, new T.HemisphereLight(0xfffaff, 0xa9988b, 1.7))
  const extent = span / 2000
  const camera = new T.OrthographicCamera(-extent, extent, extent, -extent, .1, 2)
  const views = [
    ['front',0,0], ['side',0,90],
    ...angles.flatMap(a=>[['front'+a,a,0],['back'+a,a,180]]), ['top',90,0]
  ]
  const columns = ['Tốt','Mã gốc',knightLabel,bishopLabel,rookLabel,'Hậu','Vua']
  const rows = {front:'Trước',side:'Ngang',front63:'Trước 63°',back63:'Sau 63°',top:'Đỉnh'}
  const sheet = document.createElement('canvas')
  sheet.width = 120 + 232 * columns.length
  sheet.height = 64 + 288 * Object.keys(rows).length
  const ctx = sheet.getContext('2d')
  ctx.fillStyle = '#182224'
  ctx.fillRect(0,0,sheet.width,sheet.height)
  ctx.fillStyle = '#273737'
  ctx.fillRect(120 + 232 * (window.rook?4:2),0,232,sheet.height)
  ctx.textAlign = 'center'
  ctx.font = 'bold 21px "Segoe UI"'
  ctx.fillStyle = '#eed5aa'
  columns.forEach((name,i)=>ctx.fillText(name,236 + 232*i,43))
  ctx.font = '16px "Segoe UI"'
  Object.values(rows).forEach((name,i)=>ctx.fillText(name,60,208 + 288*i))

  // Front looks toward the face from +Z in local piece space, before any team yaw.
  // Use orthographic projection at all inclinations to compare areas in mm².
  const pixels = new Uint8Array(resolution*resolution*4)
  function projection(model, [name, elevation, yaw], column) {
    const a = T.MathUtils.degToRad(elevation), b = T.MathUtils.degToRad(yaw)
    const y = .045
    camera.position.set(Math.cos(a)*Math.sin(b), y+Math.sin(a), Math.cos(a)*Math.cos(b))
    camera.up.set(-Math.sin(a)*Math.sin(b), Math.cos(a), -Math.sin(a)*Math.cos(b))
    camera.lookAt(0,y,0)
    scene.add(model)
    renderer.render(scene,camera)
    scene.remove(model)
    const gl = renderer.getContext()
    gl.readPixels(0,0,resolution,resolution,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    let mass=0, x=0, z=0
    for (let i=0;i<resolution*resolution;i++) {
      const w = pixels[4*i+3]/255
      if (!w) continue
      const u = i%resolution, v = Math.floor(i/resolution)
      if (!u || !v || u===resolution-1 || v===resolution-1) throw Error('Cắt mất biên '+model.name)
      mass+=w
      x+=w*(u+.5-resolution/2)
      z-=w*(v+.5-resolution/2)
    }
    if (!mass) throw Error('Ảnh trống '+model.name)
    if (column!==undefined && name in rows) {
      const row = Object.keys(rows).indexOf(name)
      ctx.drawImage(renderer.domElement,56,0,400,512,124+232*column,64+288*row,225,288)
    }
    return {mm2:mass*pitch*pitch, centerXZ:[x*pitch/mass,z*pitch/mass]}
  }

  const p = new T.Vector3()
  function vertices(root, visit) {
    root.updateMatrixWorld(true)
    root.traverse(mesh=>{
      if (!mesh.isMesh) return
      for (let i=0;i<mesh.geometry.attributes.position.count;i++) {
        mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).multiplyScalar(1000)
        visit(p,mesh,i)
      }
    })
  }
  function extrema() {
    const box = new T.Box3(), support = new T.Box3()
    let radius=0, diagonal=0, farthest
    function add(point) {
      box.expandByPoint(point)
      if (point.y<=.25) support.expandByPoint(point)
      const r = Math.hypot(point.x,point.z)
      if (r>radius) {
        radius=r
        farthest=point.toArray()
      }
      diagonal=Math.max(diagonal,Math.abs(point.x)+Math.abs(point.z))
    }
    const xz = b=>{const {x,z}=b.getCenter(new T.Vector3());return [x,z]}
    return {add, result:()=>({
      min:box.min.toArray(), max:box.max.toArray(), xyz:box.getSize(new T.Vector3()).toArray(),
      radius, farthest, margin:halfCell-radius, diagonal,
      centerXZ:xz(box), supportXZ:support.isEmpty()?null:xz(support)
    })}
  }
  function pointList(model) {
    const list=[]
    vertices(model,v=>list.push(v.clone()))
    return list
  }
  function compare(model, reference) {
    let peak=0, count=0
    vertices(model,v=>{peak=Math.max(peak,v.distanceTo(reference[count++]))})
    if (count!==reference.length) throw Error('Khác số đỉnh')
    return peak
  }
  // The horse is a single skinned mesh. Use the strongest bone as a spatial
  // proxy for each region, without changing the source or relying on vertex IDs.
  function horseZone(mesh,i) {
    const {skinIndex,skinWeight}=mesh.geometry.attributes
    let joint=0
    for (let k=1;k<4;k++) {
      if (skinWeight.getComponent(i,k)>skinWeight.getComponent(i,joint)) joint=k
    }
    const bone=mesh.skeleton.bones[skinIndex.getComponent(i,joint)].name
    if (bone.startsWith('Tail')) return 'tail'
    if (bone==='HorseHead' || bone==='Poll') return 'head'
    if (bone==='HorseNeck') return 'neck'
    return bone==='HorseBody'?'body':'legs'
  }
  function jumpProbe(knight, template, reference, samples) {
    knight.mount(template)
    const rig = knight.model
    const track=[]
    const points = new Map()
    rig.traverse(m=>{
      if (m.isMesh) points.set(m, Array.from({length:m.geometry.attributes.position.count},()=>new T.Vector3()))
    })
    let crossingGap=Infinity, lowest=Infinity, highest=-Infinity, verticalExtent=0
    for (const {seconds, frame, weight, lift, crossing} of samples) {
      knight.sample(frame,weight)
      let floor=Infinity, top=-Infinity, extent=0
      vertices(rig,(v,mesh,i)=>{
        floor=Math.min(floor,v.y+lift)
        top=Math.max(top,v.y+lift)
        if (!crossing) {
          points.get(mesh)[i].copy(v)
          if (v.y+lift<=tallest) extent=Math.max(extent,Math.abs(v.x),Math.abs(v.z))
        }
      })
      if (crossing) crossingGap=Math.min(crossingGap,floor-tallest)
      // Clip at the tallest possible neighbour. Also test edge intersections
      // since a high lance tip can cross the square above the other pieces.
      if (!crossing && floor<=tallest && top>tallest) {
        const cut=tallest-lift
        for (const [mesh,list] of points) {
          const indices=mesh.geometry.index.array
          for (let i=0;i<indices.length;i++) {
            const a=list[indices[i]], b=list[indices[i%3===2?i-2:i+1]]
            if ((a.y>cut)===(b.y>cut)) continue
            p.lerpVectors(a,b,(cut-a.y)/(b.y-a.y))
            extent=Math.max(extent,Math.abs(p.x),Math.abs(p.z))
          }
        }
      }
      verticalExtent=Math.max(verticalExtent,extent)
      lowest=Math.min(lowest,floor)
      highest=Math.max(highest,top)
      track.push({seconds,frame,weight,lift,floor,top,extent})
    }
    const seams=samples.filter(s=>!s.weight).map(s=>{
      knight.sample(s.frame,0)
      return compare(rig,reference)
    })
    return {maxSeam:Math.max(...seams),lowest,highest,crossingGap,verticalExtent,track}
  }
  const load = candidate=>loadPieces(async name=>{
    const bytes = candidate && name==='knight.glb' ? window.candidate : window.models[name]
    return Uint8Array.fromBase64(bytes).buffer
  })
  const base = await load(false), changed = await load(true)
  const parse = async bytes => bytes && new GLTFLoader().parseAsync(Uint8Array.fromBase64(bytes).buffer,'')
  const replacements = {b:await parse(window.bishop),r:await parse(window.rook)}
  function figureFor(create,type,side) {
    const model=create(type,side)
    if (replacements[type]) {
      const material=model.children[0].material
      model.clear().add(replacements[type].scene.clone())
      model.traverse(m=>{ if (m.isMesh) m.material=material })
    }
    return model
  }
  const names = ['p','n','candidate','b','r','q','k']
  const pieces = {}
  for (const [column,id] of names.entries()) {
    const {create,knight} = id==='candidate'?changed:base
    const type = id==='candidate'?'n':id
    const figure = figureFor(create,type,'w')
    const data = extrema()
    vertices(figure,data.add)
    const reference = pointList(figure)
    const result = pieces[id] = data.result()
    result.maxTeamDelta=compare(figureFor(create,type,'b'),reference)
    result.area={}
    result.percentPawn={}
    for (const view of views) {
      const area = projection(figure,view,column).mm2
      result.area[view[0]]=area
      result.percentPawn[view[0]]=area*100/pieces.p.area[view[0]]
    }
    const body = type==='n'?knight.model:figure
    if (type==='n') {
      knight.mount(figure)
      const layers={}, zones={}
      vertices(body,(v,mesh,i)=>{
        const layer=layers[mesh.name]??=extrema()
        layer.add(v)
        if (mesh.name==='horse') (zones[horseZone(mesh,i)]??=extrema()).add(v)
      })
      const collect=group=>Object.fromEntries(Object.entries(group).map(([name,m])=>[name,m.result()]))
      result.layers=collect(layers)
      result.horseZones=collect(zones)
      body.traverse(m=>{
        if (m.isMesh) m.visible=m.name==='horse' || m.name.startsWith('knight_rider')
      })
    } else if (replacements[type]) {
      const props=['bishop_book','bishop_crozier','rook_sword','rook_shield']
      body.traverse(m=>{if (m.isMesh) m.visible=!props.includes(m.name)})
    } else if (figure.children[1]) figure.children[1].visible=false
    result.bodyXZ=projection(body,['top',90,0]).centerXZ
    body.traverse(m=>{if(m.isMesh)m.visible=true})
  }
  const tallest = Math.max(...Object.values(pieces).map(m=>m.xyz[1]))
  for (const [id,{knight,create}] of [['n',base],['candidate',changed]]) {
    const jumps = pieces[id].jumps={}
    for (const {side,samples} of moves) {
      const figure=create('n',side)
      jumps[side]=jumpProbe(knight,figure,pointList(figure),samples)
    }
  }
  renderer.dispose()
  return {pieces,tallest,projection:{resolution,span,views},lineup:sheet.toDataURL()}
}

const take=process.argv[2]
assert.match(take,/^[a-z0-9][a-z0-9_-]{0,40}$/i)
assert.ok(![knightLock.take,bishopLock.take,rookLock.take].includes(take.toLowerCase()))
const root=new URL('../',import.meta.url)
const dir=new URL('../artifacts/scale-review/'+take+'/',root)
const out=new URL('metrics/',dir)
const candidate=await readFile(new URL('knight.glb',dir))
const files=await readdir(dir)
const bishop=files.includes('bishop.glb') ? await readFile(new URL('bishop.glb',dir)) : null
const rook=files.includes('rook.glb') ? await readFile(new URL('rook.glb',dir)) : null
const pinned=bishop && hash(bishop)===bishopLock.sha256['bishop.glb']
const pinnedRook=rook && hash(rook)===rookLock.sha256['rook.glb']
const rookLabel=pinnedRook ? 'Xe '+rookLock.take : rook ? 'Xe thử' : 'Xe'
const knightLabel=hash(candidate)===knightLock.sha256['knight.glb'] ? 'Mã '+knightLock.take : 'Mã thử'
const bishopLabel=pinned ? 'Tượng '+bishopLock.take : bishop ? 'Tượng thử' : 'Tượng'
let payload='window.candidate="'+candidate.toString('base64')+'";'
  +(bishop?'window.bishop="'+bishop.toString('base64')+'";':'')
  +(rook?'window.rook="'+rook.toString('base64')+'";':'')
if (rook) assert.ok(pinned && hash(candidate)===knightLock.sha256['knight.glb'])
if (process.argv[3]==='--balance') {
  assert.ok(pinnedRook)
  const { queenRuntime } = await import('../scripts/queen-m2.mjs')
  const { data } = await queenRuntime()
  payload+='window.rise='+JSON.stringify({StandUp:data.StandUp,SitDown:data.SitDown})+';'
}
assert.equal(hash(await readFile(new URL('candidate.js',dir))),hash(payload))
const models=await readFile(new URL('../artifacts/m31/'+lock.take+'/models.js',root))
assert.equal(hash(models),lock.sha256['models.js'])
const match=new Match()
const moves=['b1c3','b8c6'].map(uci=>{
  const from=uci.slice(0,2), side=match.position.turn
  const plan=planMotion(match.commit(match.position,{from,to:uci.slice(2)}))
  assert.equal(plan.route,'jump')
  const samples=Array.from({length:73},(_,i)=>{
    const seconds=i*plan.duration/72
    const {jump,position}=plan.sample(seconds).find(({man})=>man.square===from)
    const [a,b]=plan.flight.endpoints
    const crossing=[a,b].every(v=>Math.hypot(v.x-position.x,v.z-position.z)>1e-9)
    return {seconds,...jump,lift:position.y*1000,crossing}
  })
  return {uci,side,samples}
})
const entry='scale-probe.js'
const [bundle]=await build({
  root:fileURLToPath(root), configFile:false, publicDir:false, logLevel:'error',
  plugins:[{name:entry,enforce:'pre',
    resolveId:id=>id.endsWith(entry)?fileURLToPath(new URL('tests/'+entry,root)).replaceAll('\\','/'):null,
    load:id=>id.endsWith(entry)?
      "import * as T from 'three'; import {loadPieces} from '../scripts/m31-pieces.ts';"+
      "import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';"+
      'window.probe=options=>('+measure.toString()+')(T,GLTFLoader,loadPieces,options)':null}],
  build:{write:false,target:'es2022',lib:{entry,formats:['iife'],name:'ScaleProbe'}}
})
const browser=await chromium.launch({channel:'chrome'})
try {
  const errors=[]
  const page=await browser.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  await page.route('http://localhost/**',route=>{
    const body=route.request().url().endsWith('models.js')?models:payload
    return route.fulfill({body,contentType:'application/javascript'})
  })
  await page.addScriptTag({url:'http://localhost/models.js'})
  await page.addScriptTag({url:'http://localhost/candidate.js'})
  await page.addScriptTag({content:bundle.output.find(o=>o.type==='chunk').code})
  const angles=presets.map(p=>p.elevation)
  const {lineup,...result}=await page.evaluate(options=>window.probe(options),{angles,moves,halfCell:cell*500,bishopLabel,knightLabel,rookLabel})
  const {pieces}=result
  if (bishop) result.bishopSHA256=hash(bishop)
  if (rook) result.rookSHA256=hash(rook)
  for (const [id,pin] of [['b',pinned && bishopLock],['r',pinnedRook && rookLock]]) {
    if (!pin) continue
    assert.deepEqual(pieces[id].xyz.map(v=>+v.toFixed(7)),[pin.widthMm,pin.heightMm,pin.depthMm])
    assert.equal(+pieces[id].radius.toFixed(7),pin.radiusMm)
    assert.equal(pieces[id].maxTeamDelta,0)
  }
  Object.assign(result,{
    chrome:browser.version(),take,knightScale,modelsSHA256:hash(models),candidateSHA256:hash(candidate),
    units:'mm, mm², giây. XYZ = rộng, cao, sâu. +Z hướng trước.',
    centers:'XZ theo hộp bao, hộp bao đỉnh thấp ≤ 0,25 mm và trọng tâm ảnh đỉnh. Bỏ ngai, dùng ngựa và kỵ sĩ ở Mã. '
      +(bishop?'Ẩn sách và trượng khi đo tâm ảnh Tượng.':'Tốt, Tượng, Xe là lưới liền.')
      +(rook?' Ẩn kiếm và khiên khi đo tâm ảnh Xe.':''),
    horseZones:'Phân vùng gần đúng theo xương có trọng số lớn nhất ở mỗi đỉnh. Đầu tính cả Poll.',
    motion:'b1c3, b8c6. Khoảng hở khi dịch ngang so với đỉnh quân cao nhất. Biên X/Z khi nâng, hạ và vẫn còn thấp. Lấy mẫu rời rạc.'
  })
  await mkdir(out)
  await writeFile(new URL('lineup.png',out),Buffer.from(lineup.split(',')[1],'base64'))
  await writeFile(new URL('result.json',out),JSON.stringify(result,(_,v)=>typeof v==='number'?+v.toFixed(7):v,2))
  console.table(Object.entries(pieces).map(([id,m])=>({
    id,...Object.fromEntries(['x','y','z'].map((v,i)=>[v,m.xyz[i].toFixed(3)])),
    radius:m.radius.toFixed(3), margin:m.margin.toFixed(3),
    ...Object.fromEntries(['front63','back63','top'].map(v=>[v,m.percentPawn[v].toFixed(2)]))
  })))
  assert.deepEqual(errors,[])
  for (const [id,m] of Object.entries(pieces)) {
    assert.ok(m.margin>0 && Math.abs(m.min[1])<.0001 && m.maxTeamDelta<.0001,id)
    if (!m.jumps) continue
    assert.equal(Object.keys(m.layers).length,12)
    assert.equal(Object.keys(m.horseZones).length,5)
    for (const [team,j] of Object.entries(m.jumps)) {
      console.log(id,team,'K01 → K03 → K01',j.maxSeam,j.lowest,j.highest,j.crossingGap,j.verticalExtent)
      assert.ok(j.maxSeam<.0001 && j.lowest>-.001 && j.crossingGap>0 && j.verticalExtent<cell*500,id+team)
    }
  }
} finally {
  await browser.close()
}
