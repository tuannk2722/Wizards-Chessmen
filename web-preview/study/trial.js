import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const $ = id => document.getElementById(id)
const work = document.documentElement.hasAttribute('data-work')
if (work) {
  $('pair').hidden = true
  $('phase').parentElement.hidden = true
  $('angle').add(new Option('Góc chơi','play'))
}
const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.setScissorTest(true)
const camera = new T.OrthographicCamera(-1, 1, 1, -1, .001, 1)
const scene = new T.Scene()
scene.background = new T.Color(0x1c3034)
const key = new T.DirectionalLight(0xffefda, 2)
key.position.set(.42, .63, .65)
const rim = new T.DirectionalLight(0xffefcd, 1.6)
rim.position.set(-.4, .3, -.6)
const grid = new T.GridHelper(.36, 36, 0x779898, 0x385454)
scene.add(grid, key, rim, new T.HemisphereLight(0xf4ffff, 0xc7aaa0, 1.45))
let actors = [], serial = 0, playing = false, last = 0, f = 0, yaw = -35, slope = .13
const end = () => $('task').value === 'A' ? 212 : 180
const clamp = T.MathUtils.clamp
function dispose(root) {
  root.removeFromParent()
  root.traverse(o => {
    if (!o.isMesh) return
    o.geometry.dispose()
    o.skeleton?.dispose()
    for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose()
    o.material.dispose()
  })
}
async function read(id) {
  const script = document.createElement('script')
  script.src = id + '.js'
  try {
    const bytes = await new Promise((resolve, reject) => {
      script.onerror = () => reject(Error('Thiếu ' + script.src))
      script.onload = () => resolve(Uint8Array.fromBase64(window[id]))
      document.head.append(script)
    })
    const { scene: root, animations } = await new GLTFLoader().parseAsync(bytes.buffer, '')
    const mixer = new T.AnimationMixer(root)
    const action = mixer.clipAction(animations[0])
    action.clampWhenFinished = true
    action.setLoop(T.LoopOnce, 1).play()
    root.traverse(o => {
      if (!o.isMesh) return
      o.frustumCulled = false
      o.material.color.set(o.isSkinnedMesh ? 0xf6dbac : 0x70a9a8)
      o.material.roughness = .7
      if (o.material.normalMap) o.material.normalScale.setScalar(.66)
    })
    return { root, mixer, action, id }
  } finally {
    delete window[id]
    script.remove()
  }
}
function stop() {
  playing = false
  $('play').textContent = 'Phát'
}
async function load() {
  stop()
  const version = ++serial
  $('status').textContent = 'Đang mở chuyển động…'
  for (const a of actors) dispose(a.root)
  actors = []
  const ids = [...$('pair').value]
  $('labels').innerHTML = ids.map(i => '<div>' + (work ? $('task').value : 'Bản ') + '0' + i + '</div>').join('')
  try {
    for (const i of ids) {
      const actor = await read($('task').value + i + '_' + $('lod').value)
      if (version !== serial) return dispose(actor.root)
      actors.push(actor)
      scene.add(actor.root)
    }
    $('status').textContent = ''
    draw(f)
  } catch (e) {
    if (version === serial) $('status').textContent = e.message
  }
}
function phase(t) {
  const ease = (a,b) => {
    const u = clamp((t-a)/(b-a),0,1)
    return u*u*(3-2*u)
  }
  const w = (a,b,c,d) => ease(a,b)*(1-ease(c,d))
  return t + (end() === 180 ? -3*w(0,19,30,76)+1.5*w(106,128,134,170)
    : -2*w(0,22,27,63))
}
function draw(t) {
  f = clamp(t,0,end())
  $('time').value = f
  document.querySelector('output').value = f.toFixed(1) + ' / ' + end()
  const width = canvas.clientWidth, h = canvas.clientHeight
  if (width !== canvas.width || h !== canvas.height) renderer.setSize(width,h,false)
  const w = width / actors.length
  const mode = $('zoom').value
  const [span,y] = {full:[.123,.05],face:[.051,.069],arms:[.077,.052],feet:[.049,.014],stage:[.199,.05]}[mode]
  const v = span * Math.max(1,.75*h/w) / 2
  camera.top = v
  camera.bottom = -v
  camera.right = v*w/h
  camera.left = -camera.right
  camera.updateProjectionMatrix()
  grid.visible = mode !== 'feet'
  actors.forEach(({root,mixer,action,id},i) => {
    for (const a of actors) a.root.visible = a.root === root
    action.paused = false
    mixer.setTime(($('phase').checked && id[1] === '2' ? phase(f) : f)/30)
    root.traverse(o => {
      if (o.isSkinnedMesh) o.visible = [true, o.name !== 'Veil', ['Body','Crown'].includes(o.name)][$('layer').selectedIndex]
    })
    root.updateMatrixWorld(true)
    const z = root.getObjectByName('Pelvis').getWorldPosition(new T.Vector3()).z
    const center = new T.Vector3(0,y,mode === 'stage' ? .034 : z + (mode === 'face' ? .009 : 0))
    const a = yaw*Math.PI/180
    camera.position.set(Math.sin(a),slope,Math.cos(a)).multiplyScalar(.26).add(center)
    camera.lookAt(center)
    renderer.setViewport(i*w,0,w,h)
    renderer.setScissor(i*w,0,w,h)
    renderer.render(scene,camera)
  })
}
function setup() {
  const walk = end() === 212
  $('time').max = end()
  const pairs = work ? [walk ? '1' : '2'] : walk ? ['12','13','23','123','1','2','3'] : ['12','1','2']
  $('pair').replaceChildren(...pairs.map(s =>
    new Option([...s].map(i => '0'+i).join(' / '),s)))
  $('marks').replaceChildren(...Object.entries(walk ? {37:'Rời ngai',92:'Đứng',138:'Bước',212:'Dừng'} : {48:'Nâng',90:'Tì má',120:'Nhả',180:'Về'}).map(([t,label]) => {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = () => { stop(); draw(+t) }
    return b
  }))
  f = 0
  $('zoom').value = 'full'
  $('layer').selectedIndex = 0
  load()
}
$('task').onchange = setup
$('pair').onchange = $('lod').onchange = load
$('angle').onchange = () => {
  const angle = $('angle').value
  yaw = angle === 'play' ? -33 : +angle
  slope = angle === 'play' ? 1.14 : .13
  draw(f)
}
$('zoom').onchange = $('layer').onchange = $('phase').onchange = window.onresize = () => draw(f)
canvas.onpointerdown = e => canvas.setPointerCapture(e.pointerId)
canvas.onpointermove = e => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    yaw -= e.movementX*.5
    slope = clamp(slope+e.movementY*.007,-1.6,1.6)
    draw(f)
  }
}
$('time').oninput = () => { stop(); draw(+$('time').value) }
$('prev').onclick = () => { stop(); draw(f-1) }
$('next').onclick = () => { stop(); draw(f+1) }
function tick(now) {
  if (!playing) return
  let t = f + (now-last)*.03*Number($('speed').value)
  last = now
  if (t < 0 || t > end()) {
    if ($('loop').checked) t = (t+end())%end()
    else stop()
  }
  draw(t)
  if (playing) requestAnimationFrame(tick)
}
$('play').onclick = () => {
  if (playing) return stop()
  if (f === end() && +$('speed').value > 0) f = 0
  if (f === 0 && +$('speed').value < 0) f = end()
  playing = true
  last = performance.now()
  $('play').textContent = 'Dừng'
  requestAnimationFrame(tick)
}
const params = new URLSearchParams(location.search)
if (params.has('qa')) window.trialQA = { draw, get actors() { return actors } }
if (params.get('task') === 'B') $('task').value = 'B'
if (params.get('lod') === 'Master') $('lod').value = 'Master'
setup()
