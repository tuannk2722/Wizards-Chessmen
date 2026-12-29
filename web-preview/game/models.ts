import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadPieces } from './scaledPieces.ts'
import { loadCombat } from './combat.ts'
import { loadPawnFight } from './pawnFight'
import { fracture, type Targets } from './fracture'
import { pairing } from './pairs'
import type { Transaction } from './match'
import { stoneAudio } from './stoneAudio'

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
  async function verified(name:string){
    const bytes=await load(name)
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    const sha=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
    if(sha!==models?.[name+'.sha256'])throw Error(name)
    return bytes
  }
  const pcm=(name:string)=>verified(name).then(b=>new Float32Array(b)).catch(()=>null)
  const [move,attack]=await Promise.all([pcm('move.f32'),pcm('pawn.f32')])
  const stone=stoneAudio({move,attack})
  const targets:Targets={}
  for(const type of ['p','q'] as const){
    const asset=type==='p'?'fracture/chips.glb':'fracture/queen.glb'
    try{targets[type]=await fracture(await verified(asset),type)}
    catch{console.warn('Không tải được '+asset)}
  }
  let combat:Awaited<ReturnType<typeof loadCombat>>|null=null
  try {
    await scriptFile('combat.js')
    if(window.combat)combat=await loadCombat(window.combat,pieces,targets)
  }catch{
    console.warn('Không tải được đòn đánh của Hậu.')
  }finally{delete window.combat}
  const pawn=loadPawnFight(targets,pieces)
  function battle(tx:Transaction){
    const pair=pairing(tx)
    if(!pair || (pair.target!=='n' && !targets[pair.target]))return null
    return pair.attack==='throne' ? combat : pawn
  }
  function dispose(){
    combat?.dispose()
    pawn.dispose()
    for(const target of Object.values(targets))target.dispose()
    stone.dispose()
    pieces.dispose(gltf.scene)
  }
  return { board:gltf.scene, ...pieces, combat, pawn, stone, battle, dispose }
}
export type Models = Awaited<ReturnType<typeof loadModels>>
