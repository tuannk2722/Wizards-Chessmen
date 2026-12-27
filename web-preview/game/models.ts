import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadPieces } from '../scripts/m31-pieces.ts'

declare global {
  interface Window { models?: Record<string, string> }
  interface Uint8ArrayConstructor { fromBase64(value: string): Uint8Array<ArrayBuffer> }
}

export async function loadModels() {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.onload = () => { script.remove(); resolve() }
    script.onerror = () => { script.remove(); reject(Error('models.js')) }
    script.src = './models.js'
    document.head.append(script)
  })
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
  return { board:gltf.scene, ...pieces }
}
export type Models = Awaited<ReturnType<typeof loadModels>>
