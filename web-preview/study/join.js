import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const $ = id => document.getElementById(id)
const canvas = document.querySelector('canvas')
const phases = [...document.querySelectorAll('[data-start]')]

async function main() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .001, 1)
  const orbit = new OrbitControls(camera, canvas)
  orbit.enablePan = false
  scene.background = new T.Color(0x1c3034)
  const light = new T.DirectionalLight(0xffefda, 2)
  light.position.set(.42, .63, .65)
  const rim = new T.DirectionalLight(0xffefcd, 1.6)
  rim.position.set(-.4, .3, -.6)
  scene.add(light, rim, new T.HemisphereLight(0xf4ffff, 0xc7aaa0, 1.45))
  const floor = new T.GridHelper(.36, 36, 0x779898, 0x385454)
  scene.add(floor)
  const actors = {}
  async function load(name, base64, joined = true) {
    const bytes = Uint8Array.fromBase64(base64)
    const { scene: root, animations } = await new GLTFLoader().parseAsync(bytes.buffer, '')
    if (joined && Math.abs(animations[0].duration * 30 - 316) > .001) throw Error('Sai thời lượng')
    const mixer = new T.AnimationMixer(root)
    const action = mixer.clipAction(animations[0])
    action.clampWhenFinished = true
    action.setLoop(T.LoopOnce, 1).play()
    root.traverse(o => {
      if (!o.isMesh) return
      o.frustumCulled = false
      o.material = o.material.clone()
      o.material.color.set(o.isSkinnedMesh ? 0xf6dbac : 0x70a9a8)
      o.material.roughness = .7
      if (o.material.normalMap) {
        o.material.normalScale.setScalar(.66)
        if (['Body', 'Skirt'].includes(o.name)) o.material.defines.USE_PACKED_NORMALMAP = 1
      }
    })
    scene.add(root)
    root.visible = false
    actors[name] = { root, mixer, action }
  }
  for (const name of ['queen', 'king']) await load(name, $(name).textContent)
  let f = 0, playing = false, last = 0
  function draw(frame) {
    f = T.MathUtils.clamp(frame, 0, 316)
    $('time').value = f
    for (const [name, actor] of Object.entries(actors)) actor.root.visible = name === $('piece').value
    const { root, mixer, action } = actors[$('piece').value]
    action.paused = false
    mixer.setTime(f / 30)
    root.traverse(o => {
      if (o.isSkinnedMesh) o.visible = $('clothes').checked || ['Body', 'Crown', 'HairBeard'].includes(o.name)
    })
    root.updateMatrixWorld(true)
    const z = root.getObjectByName('Pelvis').getWorldPosition(new T.Vector3()).z
    const mode = $('zoom').value
    floor.visible = mode !== 'foot'
    const center = new T.Vector3(0, mode === 'foot' ? .009 : .05, mode === 'stage' ? .044 : z)
    camera.position.add(center.clone().sub(orbit.target))
    orbit.target.copy(center)
    orbit.update()
    renderer.render(scene, camera)
    phases.forEach((button, i) => button.classList.toggle('active',
      f >= +button.dataset.start && (!phases[i + 1] || f < +phases[i + 1].dataset.start)))
    $('clock').textContent = 'Khung ' + (+$('time').value) + ' / 316'
  }
  function view() {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setSize(w, h, false)
    const size = { stage: .195, body: .134, foot: .049 }[$('zoom').value]
    const unit = size / (2 * Math.min(w, h))
    Object.assign(camera, { left: -w*unit, right: w*unit, top: h*unit, bottom: -h*unit, zoom: 1 })
    camera.updateProjectionMatrix()
    const angle = T.MathUtils.degToRad(+$('view').value)
    camera.position.copy(orbit.target).add(new T.Vector3(Math.sin(angle), $('zoom').value === 'foot' ? -.3 : .12, Math.cos(angle)).multiplyScalar(.32))
    draw(f)
  }
  function play(value) {
    playing = value
    last = performance.now()
    $('play').textContent = value ? 'Dừng' : 'Phát'
  }
  $('play').onclick = () => {
    if (!playing && f === ($('reverse').checked ? 0 : 316)) draw(316 - f)
    play(!playing)
  }
  function seek(frame) { play(false); draw(frame) }
  $('time').oninput = () => seek(+$('time').value)
  for (const button of phases) button.onclick = () => seek(+button.dataset.start)
  $('zoom').onchange = $('view').onchange = window.onresize = view
  $('piece').onchange = $('clothes').onchange = () => draw(f)
  orbit.addEventListener('change', () => renderer.render(scene, camera))
  renderer.setAnimationLoop(now => {
    if (playing) {
      draw(f + ($('reverse').checked ? -1 : 1) * T.MathUtils.clamp(now - last, 0, 100) * .03 * +$('speed').value)
      if (f === 0 || f === 316) play(false)
    }
    last = now
  })
  view()
  $('error').hidden = true
  if (location.search === '?qa') window.joinQA = { seek, actors, load, renderer, scene, camera }
  document.body.dataset.ready = 'true'
}

main().catch(error => {
  $('error').textContent = 'Không mở được cảnh. ' + error.message + ' '
  const retry = document.createElement('button')
  retry.textContent = 'Thử lại'
  retry.onclick = () => location.reload()
  $('error').append(retry)
})
