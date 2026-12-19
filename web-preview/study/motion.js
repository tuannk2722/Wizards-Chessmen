import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const $ = id => document.getElementById(id)
async function main() {
  const { report, model } = JSON.parse($('data').textContent)
  const bytes = Uint8Array.from(atob(model), c => c.charCodeAt(0))
  const { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const canvas = document.querySelector('canvas')
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .001, 2)
  const orbit = new OrbitControls(camera, canvas)
  const mixer = new THREE.AnimationMixer(scene)
  mixer.clipAction(animations[0]).play()
  const meshes = []
  const throne = scene.getObjectByName('ThroneMesh')
  if (report.throne) {
    if (!throne?.isMesh) throw Error('Thiếu ngai')
    throne.material.color.set(0xc9b48e)
    throne.material.roughness = .8
    document.title = document.querySelector('h1').textContent = 'Hậu · Đứng lên và ngồi xuống'
  }
  scene.traverse(obj => {
    if (!obj.isSkinnedMesh) return
    meshes.push(obj)
    obj.frustumCulled = false
    obj.material.color.set(0xead2a8)
    obj.material.roughness = .8
  })
  if (meshes.length !== 4) throw Error('Thiếu lớp hình học')
  const key = new THREE.DirectionalLight(0xfff0df, 2.35)
  key.position.set(-2, 3, 4)
  const rim = new THREE.DirectionalLight(0xffebca, 2)
  rim.position.set(2, 1, -2)
  scene.add(key, rim, new THREE.HemisphereLight(0xeaf7ff, 0xa1978b, 1.35))
  const floor = new THREE.GridHelper(.12, 12, 0xb39260, 0x597074)
  floor.position.y = -.0001
  scene.add(floor)
  const draw = () => renderer.render(scene, camera)
  orbit.addEventListener('change', draw)

  function reset() {
    const angle = Number($('view').value) * Math.PI / 180
    camera.position.set(.26 * Math.sin(angle), .061, .26 * Math.cos(angle))
    camera.zoom = 1
    camera.updateProjectionMatrix()
    orbit.target.set(0, .052, throne ? .009 : 0)
    orbit.update()
    draw()
  }
  function resize() {
    const aspect = canvas.clientWidth / canvas.clientHeight
    camera.top = .062 / Math.min(1, aspect)
    camera.bottom = -camera.top
    camera.right = camera.top * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    draw()
  }
  new ResizeObserver(resize).observe(canvas)
  $('view').onchange = reset
  $('reset').onclick = () => { $('view').value = '0'; reset() }
  const { sections, fps, frames } = report
  const last = frames.length - 1
  for (const section of sections) $('chapter').add(new Option(section.name, section.start))
  let frame = 0, start = 0, end = last, pending, previous
  function pose() {
    mixer.setTime(frame / fps)
    $('time').value = Math.round(frame)
    $('label').textContent = sections.findLast(s => s.start <= Math.min(frame, end - .01)).name
    draw()
  }
  function tick(now) {
    // A callback queued during a paint can carry a timestamp before the click.
    const elapsed = previous === undefined ? 0 : Math.max(0, now - previous)
    frame = start + (frame - start + elapsed * fps * Number($('speed').value) / 1000) % (end - start)
    previous = now
    pose()
    pending = requestAnimationFrame(tick)
  }
  function pause() {
    cancelAnimationFrame(pending)
    pending = undefined
    $('play').textContent = 'Phát'
  }
  $('play').onclick = () => {
    if (pending !== undefined) return pause()
    previous = undefined
    $('play').textContent = 'Dừng'
    pending = requestAnimationFrame(tick)
  }
  $('time').oninput = () => { pause(); frame = Number($('time').value); pose() }
  $('chapter').onchange = () => {
    pause()
    const all = $('chapter').value === 'all'
    start = all ? 0 : Number($('chapter').value)
    end = all ? last : sections.find(s => s.start > start)?.start ?? last
    $('time').min = start
    $('time').max = end
    frame = start
    pose()
  }
  $('clothes').onchange = () => {
    for (const mesh of meshes) mesh.visible = mesh.name === 'Body' || $('clothes').checked
    draw()
  }
  if (location.hash === '#qa') {
    let error = 0
    const checked = throne ? [...meshes, throne] : meshes
    for (let i = 0; i <= last; i += throne ? 4 : 9) {
      mixer.setTime(i / fps)
      scene.updateMatrixWorld(true)
      for (const mesh of checked) {
        if (report.morphs && mesh.isSkinnedMesh &&
          Math.abs(mesh.morphTargetInfluences[0] - report.morphs[i][mesh.name]) > .0001) {
          throw Error('Sai biến dạng tại ' + i + ' · ' + mesh.name)
        }
        const box = new THREE.Box3().setFromObject(mesh, true)
        const [lo, hi] = frames[i][mesh.name]
        const expected = [lo[0], lo[2], -hi[1], hi[0], hi[2], -lo[1]]
        const actual = [...box.min.toArray(), ...box.max.toArray()]
        actual.forEach((v, j) => { error = Math.max(error, Math.abs(1000 * v - expected[j])) })
      }
    }
    document.body.dataset.error = error
  }
  $('time').max = last
  reset()
  resize()
  pose()
  document.body.dataset.ready = 'true'
}
main().catch(error => {
  $('label').textContent = 'Không mở được bài thử.'
  console.error(error)
})
