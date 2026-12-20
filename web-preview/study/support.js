import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createStage } from '../src/stage.js'

async function openSeat() {
  const { pose, bytes } = JSON.parse(document.getElementById('data').textContent)
  const stage = createStage(document.querySelector('main'), () => {})
  const buffer = Uint8Array.from(atob(bytes), c => c.charCodeAt(0)).buffer
  const { scene } = await new GLTFLoader().parseAsync(buffer, '')
  stage.show(scene, pose)
  document.querySelector('select').onchange = event => stage.view(event.target.value)
  document.querySelector('input').onchange = event => {
    for (const side of ['L', 'R']) scene.getObjectByName('Sleeve_' + side).visible = event.target.checked
    stage.draw()
  }
  document.body.dataset.ready = 'true'
}

openSeat().catch(error => {
  document.querySelector('nav').hidden = true
  document.querySelector('main').textContent = 'Không mở được dáng ngồi.'
  console.error(error)
})
