import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadPieces } from '../scripts/m31-pieces.ts'
import { loadCombat } from './combat'

declare global {
  interface Window { models?: Record<string, string> }
  interface Uint8ArrayConstructor { fromBase64(value: string): Uint8Array<ArrayBuffer> }
}

async function scriptFile(name:string) {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.onload = () => { script.remove(); resolve() }
    script.onerror = () => { script.remove(); reject(Error(name)) }
    script.src = './'+name
    document.head.append(script)
  })
}

export async function loadModels() {
  await scriptFile('models.js')
  const models = window.models
  delete window.models
  async function load(name: string) {
    if (!models?.[name]) throw Error(name)
    const array = Uint8Array.fromBase64(models[name])
    return array.buffer
  }
  const [gltf, pieces] = await Promise.all([
    load('board.glb').then(buffer => new GLTFLoader().parseAsync(buffer, '')),
    loadPieces(load),
  ])
  gltf.scene.traverse(node => { node.receiveShadow = true })
  let combat=null
  try {
    await scriptFile('combat.js')
    if(window.combat)combat=await loadCombat(window.combat,pieces)
  }catch{
    console.warn('Không tải được dữ liệu Hậu ăn Mã.')
  }finally{delete window.combat}
  return { board:gltf.scene, ...pieces, combat }
}
export type Models = Awaited<ReturnType<typeof loadModels>>
