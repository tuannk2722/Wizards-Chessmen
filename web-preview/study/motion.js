import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const $ = id => document.getElementById(id)
async function main() {
  const { report, model, standing } = JSON.parse($('data').textContent)
  const posture = Boolean(report.throne)
  const arms = standing && ['#arms', '#bend', '#standing'].includes(location.hash)
  if (standing) {
    const link = $('switch')
    link.hidden = false
    link.href = arms ? '#motion' : '#standing'
    link.textContent = arms ? 'Toàn bộ vận động 3A' : 'Hạ và gập tay'
    document.title = document.querySelector('h1').textContent = arms ? 'Hậu · Hạ và gập tay' : 'Hậu · Vận động 3A'
  }
  window.onhashchange = () => location.reload()
  const bytes = Uint8Array.from(atob(arms ? standing : model), c => c.charCodeAt(0))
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
  })
  if (meshes.length !== 8) throw Error('Thiếu lớp hình học')
  const key = new THREE.DirectionalLight(0xfff0df, 2.35)
  key.position.set(-2, 3, 4)
  {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    key.position.set(-.085, .19, .16)
    key.target.position.y = .05
    scene.add(key.target)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera = new THREE.OrthographicCamera(-.06, .06, .06, -.06, .08, .36)
    key.shadow.normalBias = .00014
    key.shadow.bias = -.0003
    key.shadow.radius = 1.25
    key.shadow.intensity = .52
    scene.traverse(obj => {
      if (!obj.isMesh) return
      obj.castShadow = obj.receiveShadow = true
      obj.material.shadowSide = THREE.BackSide
    })
    const fill = new THREE.DirectionalLight(0xfff3ec, .62)
    fill.position.set(3, 1, 4)
    const under = new THREE.DirectionalLight(0xffe8cc, .65)
    under.position.set(0, -4, 1)
    scene.add(fill, under)
  }
  const rim = new THREE.DirectionalLight(0xffebca, 2)
  rim.position.set(2, 1, -2)
  scene.add(key, rim, new THREE.HemisphereLight(0xeaf7ff, 0xa1978b, 1.35))
  const floor = new THREE.GridHelper(.12, 12, 0xb39260, 0x597074)
  floor.position.y = -.0001
  if (posture) scene.add(floor)
  const draw = () => renderer.render(scene, camera)
  orbit.addEventListener('change', draw)

  const focus = {
    lap: scene.getObjectByName('Hand_R'),
    rail: scene.getObjectByName('Hand_L'),
    cuff: scene.getObjectByName('Cuff_L'),
    hand: scene.getObjectByName('Middle_01_L')
  }
  const anchor = new THREE.Vector3()
  function followJoint(joint) {
    const previous = anchor.clone()
    joint.getWorldPosition(anchor)
    const offset = anchor.clone().sub(previous)
    orbit.target.add(offset)
    camera.position.add(offset)
    orbit.update()
  }
  function reset() {
    const view = $('view').value
    floor.visible = !['top', 'bottom', 'below', 'cuff'].includes(view)
    const angle = Number(view) * Math.PI / 180
    camera.position.set(.26 * Math.sin(angle), .054, .26 * Math.cos(angle))
    orbit.target.set(0, .05, throne ? .009 : 0)
    if (view === 'top') camera.position.set(0, .32, orbit.target.z + .00001)
    if (view === 'bottom') camera.position.set(0, -.22, orbit.target.z + .00001)
    if (view === 'feet') {
      orbit.target.set(0, .016, .01)
      camera.position.set(.24, .015, .047)
    }
    if (view === 'below') {
      orbit.target.set(0, .011, posture ? .017 : 0)
      camera.position.set(.04, -.22, .095)
    }
    if (view === 'drape') {
      orbit.target.set(.006, .020, posture ? .031 : .013)
      camera.position.set(.054, -.012, .29)
    }
    if (focus[view]) {
      focus[view].getWorldPosition(anchor)
      orbit.target.copy(anchor)
      const direction = new THREE.Vector3(...{
        lap: [-.156, .077, .18], rail: [.184, .032, .17],
        hand: [.23, .038, .125], cuff: [.1, -.226, .144]
      }[view])
      camera.position.copy(anchor).add(direction)
    }
    camera.zoom = 1
    camera.updateProjectionMatrix()
    orbit.update()
    draw()
  }
  function resize() {
    const aspect = canvas.clientWidth / canvas.clientHeight
    const [height, width] = { top: [.022,.043], bottom: [.022,.043],
      below: [.032,.032], cuff: [.016,.016], hand: [.009,.009],
      lap: [.017,.018], rail: [.017,.018], feet: [.02,.04], drape: [.018,.015] }[$('view').value] ?? [.058,.043]
    camera.top = Math.max(height, width / aspect)
    camera.bottom = -camera.top
    camera.right = camera.top * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    draw()
  }
  new ResizeObserver(resize).observe(canvas)
  $('view').onchange = () => { reset(); resize() }
  $('reset').onclick = () => { $('view').value = '0'; reset(); resize() }
  {
    document.body.classList.add(arms ? 'standing' : 'mobility')
    $('view').replaceChildren()
    for (const [name, angle] of [['Trước', 0], ['Trái 45°', 45], ['Trái', 90],
      ['Sau', 180], ['Phải', -90], ['Phải 45°', -45], ['Trên', 'top'],
      ['Dưới đáy', 'bottom'], ['Dưới gấu váy', 'below'], ['Trong ống tay', 'cuff'],
      ['Bàn tay', 'hand'], ['Tà váy', 'drape']]) {
      $('view').add(new Option(name, angle))
    }
    if (posture) {
      for (const [label, value] of [['Tay phải trên đùi', 'lap'], ['Tay trái trên ngai', 'rail'], ['Bước chân', 'feet']]) {
        $('view').add(new Option(label, value))
      }
    }
    const clothes = $('clothes')
    const body = scene.getObjectByName('Body')
    if (!body?.isMesh) throw Error('Thiếu cơ thể')
    clothes.onchange = () => {
      scene.traverse(obj => {
        if (obj.isMesh && obj !== body && obj !== throne && obj.name !== 'Crown') obj.visible = clothes.checked
      })
      pose()
    }
    clothes.checked = location.hash !== '#body'
    if (['#bottom', '#below', '#cuff', '#hand', '#drape'].includes(location.hash)) $('view').value = location.hash.slice(1)
    if (posture) {
      const initial = { '#lap': 'lap', '#rail': 'rail', '#feet': 'feet', '#stand': '45',
        '#return': '-90', '#posture': '45', '#seat': '45' }[location.hash]
      if (initial) $('view').value = initial
      if (location.hash === '#feet') clothes.checked = false
    }
    if (arms && location.hash === '#bend') $('view').value = '45'
    if (standing && location.hash === '#grip') $('view').value = 'hand'
  }
  const { sections, fps, frames } = arms ? {
    sections: [{name: 'Dang và hạ tay', start: 0}, {name: 'Gập và duỗi khuỷu', start: 75}],
    fps: report.armFps
  } : report
  const last = arms ? report.armFrames - 1 : frames.length - 1
  for (const section of sections) $('chapter').add(new Option(section.name, section.start))
  const initialFrame = posture ? { '#stand': 92, '#return': 142, '#feet': 55 } : { '#bend': 107, '#grip': 403 }
  let frame = initialFrame[location.hash] ?? 0, start = 0, end = last, pending, previous
  function pose() {
    mixer.setTime(frame / fps)
    $('time').value = Math.round(frame)
    const title = sections.findLast(s => s.start <= Math.min(frame, end - .01)).name
    $('label').textContent = location.hash !== '#qa'
      ? ($('clothes').checked ? title : 'Cơ thể · Đã ẩn trang phục') + ' · ' + Math.round(frame)
      : title
    if (focus[$('view').value]) followJoint(focus[$('view').value])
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
  if (location.hash === '#qa') {
    let error = 0
    const checked = throne ? [...meshes, throne] : meshes
    for (let i = 0; i <= last; i += throne ? 4 : 9) {
      mixer.setTime(i / fps)
      scene.updateMatrixWorld(true)
      for (const mesh of checked) {
        const weights = report.morphs?.[i][mesh.name]
        if (weights && (mesh.morphTargetInfluences?.length !== weights.length ||
          weights.some((w, j) => Math.abs(mesh.morphTargetInfluences[j] - w) > .0001))) {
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
  $('clothes').onchange()
  if (posture ? location.hash === '#posture' : ['#arms', '#motion'].includes(location.hash)) $('play').click()
  document.body.dataset.ready = 'true'
}
main().catch(error => {
  $('label').textContent = 'Không mở được bài thử.'
  console.error(error)
})
