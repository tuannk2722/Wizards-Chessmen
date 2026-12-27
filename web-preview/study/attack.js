import * as T from 'three'
import { queenMaterials } from './queen-m2.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const $ = id => document.getElementById(id)
const canvas = $('stage')
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
const scene = new T.Scene()
scene.background = new T.Color(0x172529)
const camera = new T.OrthographicCamera(-1,1,1,-1,.001,2)
const orbit = new OrbitControls(camera,canvas)
const key = new T.DirectionalLight(0xffe7d0,2.6)
key.position.set(.4,.8,.5)
const rim = new T.DirectionalLight(0xffecd3,2.3)
rim.position.set(-.5,.4,-.7)
const floor = new T.Mesh(new T.PlaneGeometry(1.2,1.2),new T.MeshStandardMaterial({color:0x24383e}))
floor.rotation.x = -Math.PI/2
floor.position.y = -.0001
scene.add(floor, new T.GridHelper(.6,10,0x516565,0x395256),key,rim,new T.HemisphereLight(0xfff2e2,0x908588,1.5))
const views = {
  diag:[.8,.62,1], reverse:[-.88,.66,-1], side:[1,.07,0], left:[-1,.09,0], front:[0,.12,1],
  back:[0,.1,-1], top:[0,1,.001], wristL:[1,.35,.4], wristR:[-1,.35,.4], hands:[1,.42,.64], film:[.2,.48,1], feet:[-.15,.22,1]
}
let frame = 0, playing = false
async function start() {
  const gltf = await new GLTFLoader().parseAsync(Uint8Array.fromBase64(window.data6e).buffer,'')
  const { scene: root, animations } = gltf
  const apply = await queenMaterials(gltf)
  apply('Crimson')
  delete window.data6e
  scene.add(root)
  root.traverse(o => {
    if (!o.isMesh) return
    o.frustumCulled = false
    if (o.isSkinnedMesh) return
    o.material = o.material.clone()
    o.material.color.set(o.name.includes('Probe55') ? 0xfce5bf : 0xae472f)
    o.material.roughness = .64
  })
  const mixer = new T.AnimationMixer(root)
  const action = mixer.clipAction(animations[0])
  action.setLoop(T.LoopOnce,1)
  action.clampWhenFinished = true
  action.play()
  const end = Math.round(animations[0].duration*30)
  $('time').max = end
  const marks = Array.from($('marks').options, o=>Number(o.value))
  const active = () => marks.findLastIndex(f=>f<=frame)
  function draw(f,view) {
    frame = Math.min(end,Math.max(0,f))
    action.paused = false
    // Match the float32 time keys exactly even at e.g. F33.
    mixer.setTime(Math.fround(frame/30))
    $('marks').selectedIndex=active()
    root.updateMatrixWorld(true)
    if (!view && $('view').value==='feet') view='feet'
    if (view) {
      $('view').value = view
      const feet = view === 'feet'
      root.traverse(o=>{
        if (o.isMesh && /^(Skirt|Fold|Drape|ThroneMesh|Probe55)/.test(o.name)) o.visible=!feet
      })
      orbit.target.set(0,feet ? .023 : .046,.021)
      if (view==='diag' || view==='reverse') orbit.target.set(-.015,.046,.031)
      if (feet) {
        const a=root.getObjectByName('Foot_L').getWorldPosition(new T.Vector3())
        const b=root.getObjectByName('Foot_R').getWorldPosition(new T.Vector3())
        orbit.target.copy(a).lerp(b,.5)
        orbit.target.y=.022
      }
      camera.position.copy(orbit.target).addScaledVector(new T.Vector3(...views[view]).normalize(),.35)
      camera.zoom = 1
    }
    const close = $('view').value === 'hands'
    const wrist = $('view').value.startsWith('wrist')
    if (wrist) {
      const v = $('view').value
      const hand = s => root.getObjectByName('Hand_'+s).getWorldPosition(new T.Vector3())
      const axis = hand('L').sub(hand('R'))
      const offset = new T.Vector3(...views[v]).normalize()
      offset.applyAxisAngle(new T.Vector3(0,1,0),Math.atan2(-axis.z,axis.x))
      orbit.target.copy(hand(v.at(-1)))
      camera.position.copy(orbit.target).addScaledVector(offset,.35)
    }
    if (close) {
      const offset = new T.Vector3(...views.hands).normalize()
      const heading = root.getObjectByName('Root').getWorldQuaternion(new T.Quaternion())
      const lateral = new T.Vector3(1,0,0).applyQuaternion(heading)
      offset.applyAxisAngle(new T.Vector3(0,1,0),Math.atan2(-lateral.z,lateral.x))
      const hand = s => root.getObjectByName('Hand_'+s).getWorldPosition(new T.Vector3())
      orbit.target.copy(hand('L')).lerp(hand('R'),.5)
      camera.position.copy(orbit.target).addScaledVector(offset,.35)
    }
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w,h,false)
    const wide = ['diag','reverse'].includes($('view').value)
    const half = wrist ? .014 : close ? .0295 : $('view').value==='feet' ? .032 : wide ? .114 : .098
    camera.top = half
    camera.bottom = -half
    camera.right = half*w/h
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    orbit.update()
    renderer.render(scene,camera)
    $('time').value = frame
    $('counter').value = frame.toFixed(2)+' / '+end
  }
  const stop = () => { playing=false; $('play').textContent='Phát' }
  $('view').onchange = () => draw(frame,$('view').value)
  $('time').oninput = () => { stop(); draw(+$('time').value) }
  $('marks').onchange = () => { stop(); draw(+$('marks').value) }
  function step(delta) {
    stop()
    draw(marks[(active()+delta+marks.length)%marks.length])
  }
  $('prev').onclick = ()=>step(-1)
  $('next').onclick = ()=>step(1)
  $('play').onclick = () => {
    if (playing) return stop()
    if (frame === end && +$('rate').value>0) frame=0
    if (frame === 0 && +$('rate').value<0) frame=end
    playing=true
    $('play').textContent='Dừng'
  }
  let last=performance.now(), dirty=false
  orbit.addEventListener('change', () => { dirty=true })
  window.onresize = () => { dirty=true }
  function tick(now) {
    if (playing) {
      draw(frame+(now-last)*.03*Number($('rate').value))
      if (frame===0 || frame===end) stop()
    } else if (dirty) draw(frame)
    dirty=false
    last=now
    requestAnimationFrame(tick)
  }
  draw(0,'diag')
  requestAnimationFrame(tick)
  window.take6e = { draw,root,end }
}
start().catch(e => { $('counter').value=e.message; throw e })
