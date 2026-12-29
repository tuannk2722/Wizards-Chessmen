import assert from 'node:assert/strict'
import { Box3, MathUtils, Triangle, Vector3 } from 'three'
import unscaled from '../../assets/animations/m33c.json' with {type:'json'}
import { unpack } from './glb.mjs'

// A hash pins each input separately. Check their compatibility against the
// actual M3.3A pawn surface (millimetres after centring) before bundling.
export function verifyPawnContacts({percent,cellMm},{crown,queenYaw,thronePawn},bytes){
  assert.ok([percent.p,percent.q,cellMm].every(v=>Number.isFinite(v) && v>0),'Sai tỷ lệ tiếp xúc')
  const {doc,view}=unpack(bytes)
  const [mesh]=doc.meshes[0].primitives
  function values(index,type,ArrayType){
    const a=doc.accessors[index], data=view(a.bufferView)
    assert.equal(a.componentType,type)
    assert.equal(a.type,type===5126?'VEC3':'SCALAR')
    assert.ok(!a.sparse && !doc.bufferViews[a.bufferView].byteStride)
    return new ArrayType(data.buffer,data.byteOffset+(a.byteOffset??0),a.count*(a.type==='VEC3'?3:1))
  }
  const xyz=values(mesh.attributes.POSITION,5126,Float32Array)
  const indices=values(mesh.indices,5123,Uint16Array)
  const points=Array.from({length:xyz.length/3},(_,i)=>new Vector3().fromArray(xyz,i*3)
    .multiplyScalar(1000*percent.p/100))
  const box=new Box3().setFromPoints(points)
  const offset=box.getCenter(new Vector3()).setY(box.min.y).negate()
  const up=new Vector3(0,1,0)
  function onSurface(point,label){
    const local=point.sub(offset),tri=new Triangle(),nearest=new Vector3()
    for(let i=0;i<indices.length;i+=3){
      tri.set(points[indices[i]],points[indices[i+1]],points[indices[i+2]])
      if(tri.closestPointToPoint(local,nearest).distanceTo(local)<.01)return
    }
    assert.fail('Cần đo lại tiếp xúc '+label)
  }
  // The locked seated queen and throne retain their original shape.
  const top=new Vector3().fromArray(crown)
  assert.ok(top.distanceTo(new Vector3().fromArray(unscaled.crown).multiplyScalar(percent.q/100))<.001,
    'Sai tỷ lệ vương miện Hậu')
  onSurface(top.setY(0).applyAxisAngle(up,MathUtils.degToRad(queenYaw)),'Tốt ăn Hậu')
  for(const kind of ['far','straight','diagonal']){
    const hit=thronePawn[kind]
    assert.ok(offset.distanceTo(new Vector3().fromArray(hit.bindOffset))<.001,'Sai gốc Tốt')
    if(kind!=='far')assert.ok(Math.abs(hit.attackReach-cellMm*(kind==='straight'?1:Math.SQRT2))<.001)
    const point=new Vector3().fromArray(hit.impactPoint)
    point.z-=hit.attackReach
    onSurface(point.applyAxisAngle(up,-MathUtils.degToRad(hit.targetYaw)),'Hậu ăn Tốt '+kind)
  }
}
