import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { loadPieces } from '../scripts/m31-pieces.ts'
import { Match } from '../game/match.ts'
import { boardScale, cell } from '../game/dimensions.ts'
import { center, contactShadow } from '../game/marks.ts'
import { facing, planMotion } from '../game/motion.ts'
import { perspectiveFit, presets } from '../game/view.ts'
import { royalStudy, balanceControls } from './scale-balance.ts'

// Strip later studies at build time to reproduce the approved b7 and c4 rooms.
declare const WITH_BISHOP:boolean
declare const WITH_ROOK:boolean
declare const WITH_BALANCE:boolean
const byId = (id:string) => document.getElementById(id)!
const select = (id:string) => byId(id) as HTMLSelectElement
const input = (id:string) => byId(id) as HTMLInputElement
const mode = select('mode'), side = select('side'), version = select('version')
const view = select('view'), piece = select('piece'), time = input('time')
const stage = byId('stage'), split = byId('split'), status = byId('status')
const names:Record<string,string> = {p:'Tốt',n:'Mã',b:'Tượng',r:'Xe',q:'Hậu',k:'Vua'}
const types = Object.keys(names)
const layers:Record<string,string> = {
  knight_riderfigure:'Kỵ sĩ',horse:'Ngựa',knight_riderfabric:'Áo giáp',seat:'Yên',
  knight_ridersleeveL:'Tay áo trái',knight_ridersleeveR:'Tay áo phải',
  knight_spear:'Giáo',knight_shield:'Khiên',frameL:'Đạp trái',frameR:'Đạp phải',
  strapL:'Dây trái',strapR:'Dây phải',
}
const positions:Record<string,Match['position']> = {
  start:new Match().position,
  middle:new Match('r1b2rk1/pp2qppp/1np5/8/3P4/1BR2N2/PPQ2PPP/5RK1 b - - 2 15').position,
  // d4 d5 e4 e5 c4 c5 f4 f5 Nc3 Nc6 Nf3 Nf6 Bd3 Bd6 Be3 Be6 fills c3–f6.
  crowd:new Match('r2qk2r/pp4pp/2nbbn2/2pppp2/2PPPP2/2NBBN2/PP4PP/R2QK2R w KQkq - 8 9').position,
}
// Reuse the game's exact blend and clock. Keep the root in place for inspection.
const match = new Match()
const plan = planMotion(match.commit(match.position,{from:'b1',to:'c3'})!)
type Pieces = Awaited<ReturnType<typeof loadPieces>>
type Version = 'before'|'after'
const versions:Version[] = ['before','after']
const isBoard = () => !!positions[mode.value]
const isKnight = () => mode.value === 'knight'
const isRook = () => mode.value === 'rook'
const isStatic = () => (WITH_ROOK && isRook()) || mode.value === 'bishop'
const ratio = (type:string, which:Version) => which==='after' ? +input('scale-'+type).value/100 : 1

function dimensions(group:T.Group) {
  const box = new T.Box3(), v = new T.Vector3()
  let radius = 0
  group.updateMatrixWorld(true)
  group.traverse(mesh => {
    if (!(mesh instanceof T.Mesh)) return
    for (let i=0; i<mesh.geometry.attributes.position.count; i++) {
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).multiplyScalar(1000)
      box.expandByPoint(v)
      radius = Math.max(radius, Math.hypot(v.x,v.z))
    }
  })
  const {x:width,y:height,z:depth} = box.getSize(v)
  return {width,depth,height,radius,margin:cell*500-radius}
}
const measure = (pieces:Pieces) => Object.fromEntries(types.map(t=>[t,dimensions(pieces.create(t,'w'))]))
const labels = { width:'Rộng', depth:'Sâu', height:'Cao', radius:'Bán kính', margin:'Dư xoay' }
const mm = new Intl.NumberFormat('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2})

// Alpha coverage in mm², measured in isolation at 8 px/mm. Compare the two
// fronts, backs and overheads at rest, independent of the current orbit.
function projectedAreas(renderer:T.WebGLRenderer, models:Record<Version,Pieces>, material:T.Material) {
  const size = 1024
  const target = new T.WebGLRenderTarget(size,size)
  const pixels = new Uint8Array(4*size*size)
  const camera = new T.OrthographicCamera(-.064,.064,.064,-.064,.01,2)
  const centre = new T.Vector3(0,.048,0)
  const scene = new T.Scene()
  scene.overrideMaterial = material
  renderer.setRenderTarget(target)
  function sample(figure:T.Group) {
    scene.clear().add(figure)
    return [[0,63],[180,63],[0,89.99]].map(([az,el])=>{
      camera.position.setFromSphericalCoords(1,T.MathUtils.degToRad(90-el),T.MathUtils.degToRad(az)).add(centre)
      camera.lookAt(centre)
      renderer.render(scene,camera)
      renderer.readRenderTargetPixels(target,0,0,size,size,pixels)
      let count = 0
      for (let i=3;i<pixels.length;i+=4) count+=pixels[i]
      return count/(255*8*8)
    })
  }
  const before = Object.fromEntries(types.map(t=>[t,sample(models.before.create(t,'w'))]))
  const after:typeof before = {...before,n:sample(models.after.create('n','w'))}
  if (WITH_BISHOP) after.b = sample(models.after.create('b','w'))
  if (WITH_ROOK) after.r = sample(models.after.create('r','w'))
  renderer.setRenderTarget(null)
  target.dispose()
  return {before,after}
}

function studio(board:T.Group) {
  const scene = new T.Scene()
  const key = new T.DirectionalLight(0xfff1df,2.24)
  key.position.set(-.33,.84,.29)
  const rim = new T.DirectionalLight(0xd6ecff,1.25)
  rim.position.set(.15,.2,-.52)
  const pieces = new T.Group(), guides = new T.Group(), shadows = new T.Group()
  scene.add(new T.HemisphereLight(0xf4f8ff,0xb1c7ce,1.56),key,rim,pieces,guides,shadows,board)
  return {scene,board,pieces,guides,shadows}
}

function line(points:number[][], color:number) {
  const geo = new T.BufferGeometry().setFromPoints(points.map(([x,z])=>new T.Vector3(x,0,z)))
  return new T.LineLoop(geo, new T.LineBasicMaterial({color,transparent:true,opacity:.84,depthWrite:false}))
}

function equipment() {
  const half = cell/2
  const square = line([[-half,-half],[-half,half],[half,half],[half,-half]],0xb2b9ac)
  const circle = Array.from({length:128},(_,i)=>[Math.cos(i*Math.PI/64),Math.sin(i*Math.PI/64)])
  const limit = line(circle,0xd8b77d), swept = line(circle,0x67dfca), overflow = line(circle,0xff765a)
  limit.scale.setScalar(half)
  const shadow = new T.Mesh(new T.PlaneGeometry(.068,.068),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:contactShadow()}))
  shadow.rotation.x = -Math.PI/2
  return {square,limit,swept,overflow,shadow}
}

const angles:Record<string,number[]> = {
  // Yaw, elevation, then optional close-up height, span and local X/Z in metres.
  front:[0,0], back:[180,0], right:[-90,0], left:[90,0], oblique:[-32,17], under:[-20,-62],
  rider:[-26,5,.057,.062], grip:[-62,10,.048,.047], saddle:[-90,12,.036,.049], feet:[-80,-7,.025,.041],
}

function mountStatic(pieces:Pieces, scene:T.Group) {
  const create = pieces.create
  const templates = new Map<string,T.Group>()
  for (const side of ['w','b']) {
    // Reuse the game's stone palette on the individually inspectable layers.
    const model = create(WITH_ROOK ? scene.name : 'b',side)
    const stone = (model.children[0] as T.Mesh).material as T.MeshStandardMaterial
    model.clear().add(scene.clone())
    model.traverse(mesh=>{
      if (!(mesh instanceof T.Mesh)) return
      mesh.material = stone
    })
    templates.set(side,model)
  }
  pieces.create = (type,side)=>type===(WITH_ROOK ? scene.name : 'b') ? templates.get(side)!.clone() : create(type,side)
}

async function openRoom() {
  const data = window as Window & {models?:Record<string,string>, candidate?:string, bishop?:string, rook?:string}
  const files = data.models, candidate = data.candidate
  if (!files || !candidate) throw Error('Thiếu models.js hoặc candidate.js')
  delete data.models
  delete data.candidate
  function read(name:string, replacement?:string) {
    const encoded = replacement || files![name]
    if (!encoded) throw Error(name)
    return (Uint8Array as Uint8ArrayConstructor & {fromBase64(s:string):Uint8Array<ArrayBuffer>}).fromBase64(encoded).buffer
  }
  const [before,after,board] = await Promise.all([
    loadPieces(async name=>read(name)),
    loadPieces(async name=>read(name,name==='knight.glb'?candidate:undefined)),
    new GLTFLoader().parseAsync(read('board.glb'),''),
  ])
  if (!before.knight || !after.knight) throw Error('Thiếu K03')
  if (WITH_BISHOP) {
    if (!data.bishop) throw Error('Thiếu Tượng trong candidate.js')
    const bishop = await new GLTFLoader().parseAsync(read('bishop.glb',data.bishop),'')
    delete data.bishop
    if (WITH_ROOK) bishop.scene.name = 'b'
    mountStatic(after,bishop.scene)
  }
  if (WITH_ROOK) {
    if (!data.rook) throw Error('Thiếu Xe trong candidate.js')
    const rook = await new GLTFLoader().parseAsync(read('rook.glb',data.rook),'')
    delete data.rook
    rook.scene.name = 'r'
    mountStatic(after,rook.scene)
  }
  const models = {before,after}
  const royals = WITH_BALANCE ? await royalStudy(read) : null
  const metrics = {before:measure(before),after:measure(after)}
  const studios = {before:studio(board.scene),after:studio(board.scene.clone())}
  const renderer = new T.WebGLRenderer({canvas:document.querySelector('canvas')!,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.setScissorTest(true)
  const ortho = new T.OrthographicCamera(-1,1,1,-1,.001,4)
  const perspective = new T.PerspectiveCamera(40,1,.001,4)
  const controls = new OrbitControls(ortho,renderer.domElement)
  controls.minZoom=.4
  controls.maxZoom=18
  const kit = equipment()
  const solid = new T.MeshBasicMaterial({color:0xf9f5e8,side:T.DoubleSide})
  const areas = projectedAreas(renderer,models,solid)
  const hidden = new Set<string>()
  let camera:T.Camera = ortho
  let playing = false, tick = 0, last = 0
  let width = 1, height = 1

  function report() {
    if (WITH_BALANCE) balance!.report()
    const type = piece.value
    const original = metrics.before[type], study = metrics.after[type], scale = ratio(type,'after')
    byId('metrics').innerHTML = (Object.keys(labels) as (keyof typeof labels)[]).map(key=>{
      const value = key==='margin' ? cell*500-study.radius*scale : study[key]*scale
      return `<tr><td>${labels[key]}</td><td>${mm.format(original[key])}</td>
        <td data-danger="${value<0}">${mm.format(value)}</td></tr>`
    }).join('')
    byId('areas').innerHTML = ['Mặt trước 63°','Mặt sau 63°','Từ trên'].map((title,i)=>{
      const values = versions.map(v=>{
        const footprint = (t:string) => areas[v][t][i]*ratio(t,v)**2
        return `<td>${Math.round(100*footprint(type)/footprint('p'))}%</td>`
      })
      return `<tr><td>${title}</td>${values.join('')}</tr>`
    }).join('')
    const over = types.filter(t=>metrics.after[t].radius*ratio(t,'after')>cell*500)
    byId('alert').dataset.danger = String(over.length>0)
    byId('alert').textContent = over.length ? over.map(t=>names[t]).join(', ')+' vượt ô khi xoay.' : ''
    for (const t of types) byId('pct-'+t).textContent = input('scale-'+t).value+'%'
  }

  function compose(which:Version) {
    const world = studios[which], source = models[which]
    const {pieces,guides,shadows} = world
    const mono = input('mono').checked
    pieces.clear()
    guides.clear()
    shadows.clear()
    world.board.visible = !mono && isBoard()
    guides.visible = input('guides').checked
    shadows.visible = !mono

    function put(t:string, color:string, at:T.Vector3, yaw:number) {
      const group = new T.Group()
      const template = source.create(t,color)
      let figure = template
      if (WITH_BALANCE && (t==='k' || t==='q')) {
        if (select('actors').value.includes(t)) figure = royals!.mount(t,template)
        figure.children[1].visible = input('chairs').checked
      }
      if (WITH_BISHOP && isStatic() && which==='after') {
        figure.traverse(mesh=>{if (mesh instanceof T.Mesh) mesh.visible = !hidden.has(mesh.name)})
      }
      if (isKnight()) {
        source.knight!.mount(template)
        figure = source.knight!.model
        figure.traverse(mesh=>{
          if (mesh instanceof T.SkinnedMesh) mesh.visible = !hidden.has(mesh.name)
        })
      }
      if (mono) figure.traverse(mesh=>{if (mesh instanceof T.Mesh) mesh.material = solid})
      const scale = ratio(t,which)
      group.position.copy(at)
      group.rotation.y = yaw
      group.scale.setScalar(scale)
      group.add(figure)
      pieces.add(group)
      const shadow = kit.shadow.clone()
      shadow.position.copy(at).y = .0001
      shadow.scale.setScalar(scale)
      shadows.add(shadow)
      const radius = metrics[which][t].radius * scale / 1000
      const sweep = (radius>cell/2 ? kit.overflow : kit.swept).clone()
      sweep.scale.setScalar(radius)
      const guide = new T.Group()
      guide.add(kit.square.clone(),kit.limit.clone(),sweep)
      guide.position.copy(at).y=.00024
      guides.add(guide)
    }

    if (isBoard()) {
      const position = positions[mode.value]
      for (const m of position.men) put(m.type,m.color,center(m.square),facing(position,m))
    } else {
      const rows = mode.value==='army' ? ['rnbqkbnr','pppppppp','rnbqkbnr','pppppppp']
        : [WITH_ROOK && isRook() ? 'r' : WITH_BISHOP && isStatic() ? 'b' : isKnight() ? 'n' : mode.value==='pair' ? select('a').value+select('b').value : types.join('')]
      const yaw = T.MathUtils.degToRad(-(angles[view.value]?.[0] ?? 0))
      rows.forEach((row,i)=>[...row].forEach((t,j)=>{
        const color = rows.length===4 && i<2 ? (side.value==='w'?'b':'w') : side.value
        const z = rows.length===4 ? (i-1.5)*1.6*cell : 0
        put(t,color,new T.Vector3((j-(row.length-1)/2)*cell,0,z),yaw)
      }))
    }
  }

  function pose() {
    if (WITH_BALANCE && !isKnight()) return royals!.sample(+time.value)
    if (!isKnight()) return
    const {frame,weight} = plan.sample(+time.value/1000).find(t=>t.jump)!.jump!
    for (const v of versions) models[v].knight!.sample(frame,weight)
    byId('frame').textContent = weight===0 ? 'K01 · F0' : `K03 F${frame.toFixed(1)} · ${Math.round(weight*100)}%`
  }

  function draw() {
    const both = version.value==='split'
    const stack = both && (width<height || mode.value==='line')
    split.hidden = !both
    split.classList.toggle('stack',stack)
    const w = both && !stack ? Math.floor(width/2) : width
    const h = stack ? Math.floor(height/2) : height
    const preset = presets.find(p=>String(p.elevation)===view.value)
    const az = controls.getAzimuthalAngle()
    const el = Math.PI/2-controls.getPolarAngle()
    const span = Math.abs(Math.sin(az))+Math.abs(Math.cos(az))
    let scaleY:number
    camera = ortho
    if (isBoard() && preset?.distance) {
      const fit = perspectiveFit(w,h,az,el,preset.distance,preset.fill!)
      perspective.position.copy(ortho.position)
      perspective.quaternion.copy(ortho.quaternion)
      perspective.fov = fit.fov
      perspective.zoom = ortho.zoom
      perspective.setViewOffset(w,h,0,fit.offset,w,h)
      perspective.updateProjectionMatrix()
      scaleY = 2*preset.distance*Math.tan(T.MathUtils.degToRad(fit.fov/2))
      camera = perspective
    } else if (isBoard()) {
      const sx = .636*boardScale*span
      const sy = boardScale*(.631*span*Math.abs(Math.sin(el))+.174*Math.cos(el))
      scaleY = Math.max(sy,sx*h/w)
    } else {
      // Both panes keep a common mm/pixel ratio, independent of the candidate dimensions.
      const [sx,sy] = mode.value==='line' ? [.465,WITH_BALANCE ? .18 : .17] : mode.value==='army' ? [.64,.54]
        : WITH_BISHOP && isStatic() ? [.084,.118] : isKnight() ? [.119,.128] : [.182,WITH_BALANCE ? .18 : .152]
      const detailSpan = ((WITH_BISHOP && isStatic()) || isKnight()) && angles[view.value]?.[3]
      scaleY = detailSpan ? detailSpan*Math.max(1,h/w) : Math.max(sy,sx*h/w)
    }
    ortho.top = scaleY/2
    ortho.bottom = -ortho.top
    ortho.right = ortho.top*w/h
    ortho.left = -ortho.right
    if (WITH_BISHOP) {
      // Cut through the torso to inspect the back cover or shield fastenings.
      ortho.near = isStatic() && ((WITH_ROOK && view.value==='strap') || view.value==='thumb') ? controls.getDistance()-.003 : .001
    }
    ortho.updateProjectionMatrix()
    const shown:Version[] = both ? versions : [version.value as Version]
    shown.forEach((v,i)=>{
      const x = stack ? 0 : i*w, y = stack ? (1-i)*h : 0
      renderer.setScissor(x,y,w,h)
      renderer.setViewport(x,y,w,h)
      renderer.render(studios[v].scene,camera)
    })
  }

  function home() {
    const preset = presets.find(p=>String(p.elevation)===view.value)
    const [yaw,tilt,focus] = angles[view.value] ?? [0,preset!.elevation]
    const polar = T.MathUtils.degToRad(90-tilt)
    const azimuth = isBoard() ? T.MathUtils.degToRad(yaw)+(side.value==='w'?0:Math.PI) : 0
    controls.target.set(0,isBoard() ? preset?.distance ? 0 : -.036*boardScale*Math.sin(polar)
      : focus ?? .042*Math.sin(polar),0)
    if (WITH_BALANCE && !isBoard() && !isKnight() && !isStatic()) controls.target.y=.056*Math.sin(polar)
    if (WITH_BISHOP && isStatic()) {
      const [, ,height=.048, ,x=0,z=0] = angles[view.value] ?? []
      controls.target.set(x,height,z).applyAxisAngle(new T.Vector3(0,1,0),-T.MathUtils.degToRad(yaw))
    }
    ortho.zoom = 1
    ortho.position.setFromSphericalCoords(preset?.distance ?? 1.5,polar,azimuth).add(controls.target)
    controls.update()
    draw()
  }

  function refresh(reset=false) {
    report()
    if (WITH_BALANCE) royals!.reset()
    versions.forEach(compose)
    pose()
    if (reset) home()
    else draw()
  }

  function stop() {
    playing = false
    cancelAnimationFrame(tick)
    byId('play').textContent = 'Phát'
  }

  function advance(now:number) {
    const speed = +select('speed').value
    if (WITH_BALANCE && !isKnight()) elapsed += Math.max(0,now-last)*speed*30/1000
    else elapsed += Math.max(0,now-last)*speed
    last = now
    time.value = String(elapsed)
    pose()
    draw()
    if (speed<0 ? elapsed<=0 : elapsed>=+time.max) stop()
    else tick = requestAnimationFrame(advance)
  }

  let elapsed = 0
  time.max = String(plan.travel*1000)
  time.oninput = () => { stop(); pose(); draw() }
  byId('play').onclick = () => {
    if (playing) return stop()
    const forward = +select('speed').value>0
    elapsed = +time.value
    if (forward && elapsed>=+time.max) elapsed = 0
    if (!forward && elapsed<=0) elapsed = +time.max
    playing = true
    byId('play').textContent = 'Dừng'
    last = performance.now()
    tick = requestAnimationFrame(advance)
  }
  byId('rest').onclick = () => { stop(); time.value='0'; pose(); draw() }
  document.addEventListener('visibilitychange',()=>{if (document.hidden) stop()})

  for (const t of types) {
    for (const id of ['a','b','piece']) select(id).add(new Option(names[t],t))
    const label = document.createElement('label')
    label.innerHTML = `${names[t]}<input type="range" id="scale-${t}" min="70" max="130" value="100"><output id="pct-${t}"></output>`
    byId('scales').append(label)
    input('scale-'+t).oninput = () => {
      if (version.value==='before') version.value='after'
      piece.value=t
      refresh()
    }
  }
  select('a').value = piece.value = 'n'
  piece.onchange = report
  byId('reset').onclick = () => {
    types.forEach(t=>input('scale-'+t).value='100')
    refresh()
  }
  if (WITH_BISHOP) {
    mode.add(new Option('Tượng · Tư thế nghỉ','bishop'))
    mode.value='bishop'
    select('a').value='b'
    select('b').value='n'
    Object.assign(layers,{
      bishop_bodyfigure:'Cơ thể',bishop_bodyfabric:'Áo lễ',bishop_cope:'Áo choàng',
      bishop_bodysleeveL:'Tay áo trái',bishop_bodysleeveR:'Tay áo phải',
      bishop_book:'Sách',bishop_crozier:'Trượng',
    })
    const group = document.createElement('optgroup')
    group.id = 'bishopDetail'
    group.label = 'Cận Tượng'
    function add(id:string,name:string,...angle:number[]) {
      angles[id]=angle
      group.append(new Option(name,id))
    }
    add('book','Tay phải · gáy sách',-32,8,.049,.031,-.008,.010)
    add('crozier','Tay trái · trượng',32,8,.052,.031,.009,.011)
    add('thumb','Mặt cắt · ngón cái sau sách',128,7,.049,.016,-.006,.010)
    add('palm','Lòng tay · trượng',-52,7,.051,.016,.009,.012)
    add('seam','Mép áo trước',0,0,.056,.050,0,.010)
    add('cuffs','Lòng tay áo',0,-32,.047,.055,0,.010)
    add('hem','Dưới gấu',0,-75,.010,.070)
    add('rear63','Sau 63°',180,63)
    view.append(group)
  }
  if (WITH_ROOK) {
    mode.add(new Option('Xe · Tư thế nghỉ','rook'))
    mode.value='rook'
    select('a').value='r'
    Object.assign(layers,{
      rook_bodyfigure:'Cơ thể',rook_bodyfabric:'Vạt áo',
      rook_bodysleeveL:'Tay áo trái',rook_bodysleeveR:'Tay áo phải',
      rook_sword:'Kiếm',rook_shield:'Khiên',
    })
    const group = document.createElement('optgroup')
    group.id = 'rookDetail'
    group.label = 'Cận Xe'
    function add(id:string,name:string,...angle:number[]) {
      angles[id]=angle
      group.append(new Option(name,id))
    }
    add('sword','Tay phải · chuôi kiếm',30,12,.049,.024,-.015,.012)
    add('wrist','Cổ tay phải',-58,6,.049,.033,-.016,.008)
    add('blade','Cạnh kiếm · chính diện',0,0,.066,.055,-.012,.014)
    add('shieldArm','Khuỷu trái · sau khiên',120,-10,.054,.042,.013,-.001)
    add('armProfile','Tay trái · nhìn ngang',54,10,.054,.036,.009,0)
    add('innerElbow','Tay trái · nếp khuỷu',33,24,.054,.035,.010,0)
    add('shoulder','Vai trái · ngang',90,-4,.056,.027,.015,-.005)
    add('shoulderBack','Vai trái · sau',146,-9,.057,.023,.016,-.007)
    add('shoulderUnder','Vai trái · dưới',122,-45,.057,.022,.016,-.007)
    add('strap','Mặt cắt · tay trái và đai',-163,8,.048,.035,.003,.006)
    add('rookPalm','Tay trái · nắm khiên',-77,-35,.048,.027,-.002,.009)
    add('elbows','Khuỷu và vai',0,20,.054,.058)
    add('rookCuffs','Lòng tay áo',-15,-26,.049,.056,0,.007)
    add('rookHem','Dưới gấu',0,-75,.010,.070)
    add('rookRear63','Sau 63°',180,63)
    view.append(group)
  }
  // Enumerate names once, without parenting the live jump rig to the study.
  ;(WITH_ROOK ? new T.Group().add(after.knight.model.clone(),after.create('b','w'),after.create('r','w'))
    : WITH_BISHOP ? new T.Group().add(after.knight.model.clone(),after.create('b','w')) : after.knight.model).traverse(mesh=>{
    if (!(mesh instanceof (WITH_BISHOP ? T.Mesh : T.SkinnedMesh))) return
    const label = document.createElement('label')
    const box = document.createElement('input')
    box.type='checkbox'
    box.value=mesh.name
    box.checked=true
    box.onchange=()=>{
      if (box.checked) hidden.delete(mesh.name)
      else hidden.add(mesh.name)
      refresh()
    }
    label.append(box,layers[mesh.name] ?? mesh.name)
    byId('layers').append(label)
  })
  byId('showAll').onclick=()=>{
    hidden.clear()
    byId('layers').querySelectorAll('input').forEach(box=>box.checked=true)
    refresh()
  }
  mode.onchange = () => {
    stop()
    if (!WITH_BALANCE || isKnight() || isStatic() || time.max!=='196') time.value='0'
    byId('pair').hidden = mode.value!=='pair'
    byId('motion').hidden = byId('detail').hidden = byId('inspection').hidden = !isKnight()
    for (const t of types) input('scale-'+t).parentElement!.hidden = isKnight() && t!=='n'
    if (WITH_BISHOP) {
      const still = isStatic()
      byId('bishopDetail').hidden = !still
      const panel = byId('inspection')
      panel.hidden = !still && !isKnight()
      panel.querySelector('h2')!.firstChild!.textContent = still ? 'Lớp Tượng' : 'Lớp Mã'
      panel.querySelector('p')!.textContent = still
        ? 'Ẩn lớp trên bản sau. Đối chứng là một lưới liền. Số đo dùng đủ bảy lớp.'
        : 'Trộn K01 và K03 tại chỗ theo nhịp nhảy của ván. Số đo dùng toàn cụm ở K01 F0.'
      byId('layers').querySelectorAll('input').forEach(box=>{
        box.parentElement!.hidden = WITH_ROOK
          ? still ? !box.value.startsWith(mode.value+'_') : /^(bishop|rook)_/.test(box.value)
          : still!==box.value.startsWith('bishop_')
      })
      if (still) {
        piece.value=WITH_ROOK && isRook() ? 'r' : 'b'
        for (const t of types) input('scale-'+t).parentElement!.hidden = t!==(WITH_ROOK && isRook() ? 'r' : 'b')
      }
      if (WITH_ROOK) {
        byId('rookDetail').hidden = !isRook()
        if (isRook()) {
          byId('bishopDetail').hidden = true
          panel.querySelector('h2')!.firstChild!.textContent = 'Lớp Xe'
          panel.querySelector('p')!.textContent = 'Ẩn khiên để soi hai tay, ẩn kiếm để xem tay trái nắm khiên. Mặt cắt cho thấy đai. Số đo dùng đủ sáu lớp.'
        }
      }
    }
    if (isKnight()) piece.value='n'
    if (mode.value==='pair') piece.value=select('a').value
    if (WITH_BALANCE) balance!.layout(isKnight(),isStatic(),plan.travel*1000)
    view.value = isBoard() || mode.value==='army' ? '63' : WITH_BISHOP && isStatic() ? 'front' : 'oblique'
    refresh(true)
  }
  select('a').onchange = select('b').onchange = event => {
    if (WITH_BALANCE) balance!.layout(false,false,plan.travel*1000)
    piece.value = (event.target as HTMLSelectElement).value
    refresh()
  }
  side.onchange = () => refresh(isBoard())
  version.onchange = draw
  view.onchange = () => refresh(true)
  input('mono').onchange = input('guides').onchange = () => refresh()
  byId('home').onclick = renderer.domElement.ondblclick = home
  controls.addEventListener('change',draw)
  function resize() {
    width = stage.clientWidth
    height = stage.clientHeight
    renderer.setSize(width,height,false)
    draw()
  }
  const balance = WITH_BALANCE ? balanceControls(()=>refresh(),stop,after.create,royals!) : null
  resize()
  mode.dispatchEvent(new Event('change'))
  new ResizeObserver(resize).observe(stage)
  Object.assign(window,{review:{before,after,metrics,areas,plan,renderer,get camera(){return camera}}})
  if (WITH_BALANCE) Object.assign((window as Window & {review?:object}).review!,{studios})
  status.hidden = true
  document.body.dataset.ready = 'true'
}

openRoom().catch(error=>{
  status.textContent='Không thể mở phòng duyệt. '+error.message
  console.error(error)
})
