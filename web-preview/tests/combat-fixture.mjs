import {readFile} from 'node:fs/promises'
import {Group,Scene} from 'three'
import {loadPieces} from '../game/scaledPieces.ts'
import {center} from '../game/marks.ts'

// The CPU tests exercise the real playback path. Only texture decoding
// and the dust sprite's Canvas2D surface are stubbed.
export async function combatFixture(dir){
  globalThis.self=globalThis
  globalThis.window=globalThis
  Uint8Array.fromBase64??=value=>Uint8Array.from(Buffer.from(value,'base64'))
  globalThis.createImageBitmap=async()=>({})
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
  })})}
  async function data(file){
    const raw=await readFile(new URL(file,dir),'utf8')
    return JSON.parse(raw.slice(raw.indexOf('=')+1,-1))
  }
  const models=await data('models.js')
  const pieces=await loadPieces(async file=>Uint8Array.fromBase64(models[file]).buffer)
  const pack=await data('combat.js')
  function board(tx){
    const scene=new Scene(),group=new Group(),feet=new Group()
    scene.add(group,feet)
    for(const man of tx.before.men){
      const model=pieces.create(man.type,man.color)
      model.userData.id=man.id
      model.position.copy(center(man.square))
      group.add(model)
      const foot=new Group()
      foot.userData.at=man.square
      feet.add(foot)
    }
    return {scene,group,feet}
  }
  return {pieces,pack,board}
}
