// Sample the real GLBs and playback clock. Vertex reads are for QA only.
import assert from 'node:assert/strict'
import * as T from 'three'
import {gameDir} from '../scripts/m31-lock.mjs'
import {combatFixture} from './combat-fixture.mjs'
import {loadCombat} from '../game/combat.ts'
import {Match} from '../game/match.ts'
import {perspectiveFit,presets} from '../game/view.ts'

const dir=gameDir(process.argv[2])
const {pieces,pack,board}=await combatFixture(dir)
const combat=await loadCombat(pack,pieces)
const v=new T.Vector3(), local=new T.Matrix4(), projection=new T.Matrix4()
const black='k6q/8/8/8/8/8/8/1K5N b - - 0 1'
const white='n5k1/8/8/8/8/8/8/Q6K w - - 0 1'
for(const [fen,from,to,width,height,index,step] of [
  [black,'h8','h1',972,477,2,1],
  [black,'h8','h1',1200,599,2,3],
  [white,'a1','a8',620,805,1,3],
  [white,'a1','a8',1216,597,2,2],
  ['6k1/8/8/8/8/6K1/8/Nq6 b - - 0 1','b1','a1',810,620,2,3],
]){
  const game=new Match(fen)
  const tx=game.commit(game.position,{from,to})
  assert.ok(tx)
  const {distance,fill,elevation}=presets[index]
  const yaw=tx.move.color==='w'?0:Math.PI, tilt=T.MathUtils.degToRad(elevation)
  const {fov,offset}=perspectiveFit(width,height,yaw,tilt,distance,fill)
  const camera=new T.PerspectiveCamera(fov,width/height,.01,4)
  camera.setViewOffset(width,height,0,offset,width,height)
  camera.position.setFromSphericalCoords(distance,Math.PI/2-tilt,yaw)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const initial=camera.projectionMatrix.clone()
  const {scene,group,feet}=board(tx)
  const fight=combat.play(tx,scene,camera,group,feet)
  const stage=scene.getObjectByName('Queen × Knight')
  let peak=0,worst,mesh,frames=0
  for(let i=0;i<fight.duration*60;i+=step){
    const view=fight.update(i/60,{cinematic:true,muted:true,speed:1,volume:0},false)
    if(i)assert.notEqual(view,camera)
    scene.updateMatrixWorld(true)
    projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
    stage.traverseVisible(m=>{
      if(!m.isSkinnedMesh && m.name!=='ThroneMesh')return
      local.multiplyMatrices(projection,m.matrixWorld)
      for(let j=0;j<m.geometry.attributes.position.count;j++){
        m.getVertexPosition(j,v).applyMatrix4(local)
        const extent=Math.max(Math.abs(v.x),Math.abs(v.y))
        if(extent>peak){peak=extent;worst=i/60;mesh=m.name}
        assert.ok(Math.abs(v.z)<1)
      }
    })
    frames++
  }
  assert.equal(fight.stop(),camera)
  assert.ok(initial.equals(camera.projectionMatrix))
  console.log({from,to,width,height,frames,peak,worst,mesh})
  assert.ok(peak<1 && peak>0)
}
combat.dispose()
pieces.dispose(new T.Group())
