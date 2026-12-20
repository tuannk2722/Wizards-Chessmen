import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createStage } from './stage.js'

const byId = id => document.getElementById(id)
const notice = byId('notice')
const loader = new GLTFLoader()
const views = [...document.querySelectorAll('[data-view]')]
let stage, model, request = 0

function selectView(view) {
  for (const button of views) button.setAttribute('aria-pressed', button.dataset.view === view)
  if (view) stage.view(view)
}

function surface() {
  model.traverse(obj => {
    if (!obj.isMesh) return
    obj.material.normalScale.setScalar(byId('detail').checked ? 1 : 0)
    if (!obj.material.normalMap) {
      const flat = !byId('detail').checked
      if (obj.material.flatShading !== flat) {
        obj.material.flatShading = flat
        obj.material.needsUpdate = true
      }
    }
    obj.material.wireframe = byId('wire').checked
  })
  stage.draw()
}

function dispose(group) {
  group?.traverse(obj => {
    if (!obj.isMesh) return
    obj.geometry.dispose()
    const map = obj.material.normalMap
    map?.image.close?.()
    map?.dispose()
    obj.material.dispose()
  })
}

function error(message) {
  notice.hidden = false
  notice.textContent = message + '. '
  const retry = document.createElement('button')
  retry.textContent = 'Thử lại'
  retry.onclick = () => location.reload()
  notice.append(retry)
  document.body.dataset.ready = 'error'
}

async function load(entry, pose) {
  const token = ++request
  document.body.dataset.ready = 'loading'
  notice.hidden = false
  notice.textContent = 'Đang tải mô hình…'
  try {
    const { scene } = await loader.loadAsync('./preview/' + entry.assetId + '/' + pose.model)
    if (token !== request) return dispose(scene)
    stage.show(scene, pose)
    dispose(model)
    model = scene
    surface()
    byId('title').textContent = entry.label
    byId('height').textContent = pose.sizeMm[2].toFixed(2).replace('.', ',') + ' mm'
    byId('triangles').textContent = pose.triangles.toLocaleString('vi-VN')
    byId('layers').replaceChildren()
    for (const [name, label] of Object.entries(pose.layers)) {
      const row = document.createElement('label')
      const toggle = document.createElement('input')
      toggle.type = 'checkbox'
      toggle.checked = true
      toggle.onchange = () => {
        model.getObjectByName(name).visible = toggle.checked
        stage.draw()
      }
      row.append(toggle, label)
      byId('layers').append(row)
    }
    for (const button of byId('poses').children) {
      button.setAttribute('aria-pressed', button.dataset.pose === pose.id)
    }
    notice.hidden = true
    document.body.dataset.ready = pose.id
  } catch (reason) {
    if (token !== request) return
    console.error(reason)
    error('Không tải được mô hình ' + entry.label + ' · ' + pose.label)
  }
}

function choose(entry) {
  byId('poses').replaceChildren()
  for (const pose of entry.poses) {
    const button = document.createElement('button')
    button.dataset.pose = pose.id
    button.textContent = pose.label
    button.onclick = () => load(entry, pose)
    byId('poses').append(button)
  }
  return load(entry, entry.poses.find(p => p.id === entry.defaultPose) ?? entry.poses[0])
}

async function start() {
  const response = await fetch('./preview/catalog.json')
  if (!response.ok) throw new Error('Thiếu danh mục')
  const catalog = await response.json()
  stage = createStage(byId('stage'), () => selectView(null))
  for (const button of views) button.onclick = () => selectView(button.dataset.view)
  byId('reset').onclick = () => selectView('hero')
  byId('wire').onchange = byId('detail').onchange = () => model && surface()
  const select = byId('character')
  for (const entry of catalog) select.add(new Option(entry.label, entry.assetId))
  select.hidden = catalog.length === 1
  select.onchange = () => choose(catalog[select.selectedIndex])
  await choose(catalog[0])
}

start().catch(reason => {
  console.error(reason)
  error('Không mở được trình xem 3D')
})
