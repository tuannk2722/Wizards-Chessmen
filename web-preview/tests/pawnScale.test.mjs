import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Group, Quaternion, Vector3 } from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { fracture, sweptParts } from '../game/fracture.ts'
import { loadPieces } from '../game/scaledPieces.ts'
import { breakPawn } from '../game/pawnBreak.ts'
import { clip } from '../pawn/attack.ts'
import { verifyPawnContacts } from '../scripts/pawn-contacts.mjs'
import { hash, unpack } from '../scripts/glb.mjs'
import contacts from '../../assets/animations/scale-pawn.json' with {type:'json'}
import scale from '../../assets/scale.json' with {type:'json'}
import { gameDir } from '../scripts/m31-lock.mjs'
import archive from '../../assets/scale-f.json' with {type:'json'}

const bundle=await readFile(new URL('models.js',gameDir()))
assert.equal(hash(bundle),archive.files['models.js'])
const data=JSON.parse(bundle.toString().slice('window.models='.length,-1))
const load=name=>Uint8Array.from(Buffer.from(data[name],'base64')).buffer

test('T-19 · từ chối điểm chạm cũ khi đổi tỷ lệ Tốt hoặc Hậu',()=>{
  const pawn=Buffer.from(load('pawn.glb'))
  verifyPawnContacts(scale,contacts,pawn)
  for(const type of ['p','q']){
    const changed=structuredClone(scale)
    changed.percent[type]-=5
    assert.throws(()=>verifyPawnContacts(changed,contacts,pawn),/tiếp xúc|vương miện/)
  }
  for(const hit of ['far','straight','diagonal']){
    const stale=structuredClone(contacts)
    stale.thronePawn[hit].impactPoint[0]+=5
    assert.throws(()=>verifyPawnContacts(scale,stale,pawn),/tiếp xúc/)
  }
})

test('PHYS · ráp 12 mảnh, so mặt cắt, tâm và bao va chạm của Tốt ở 100% và 95%',async t=>{
  globalThis.self=globalThis
  globalThis.createImageBitmap=async()=>({})
  const bytes=load('fracture/chips.glb')
  const {doc}=unpack(Buffer.from(bytes))
  const original=scale.percent.p
  const close=(a,b)=>assert.ok(a.distanceTo(b)<1e-6,JSON.stringify([a,b]))
  const colliders=t.mock.method(RAPIER.World.prototype,'createCollider')
  try{
    for(const percent of [original,95]){
      // Process-local only. Load both paths after the simulated change.
      scale.percent.p=percent
      const pieces=await loadPieces(load)
      const target=await fracture(bytes,'p')
      const swept=sweptParts(target)
      const pawn=pieces.create('p','b')
      pawn.position.set(.035,0,-.105)
      pawn.rotation.y=Math.PI/4
      const pose=()=>({position:pawn.position.clone().setY(.059*percent/100),rotation:new Quaternion()})
      const world=breakPawn(target.chips,target.parts,pose,pawn.rotation.y,pawn.children[0].position,[])
      try{
        const hammer=colliders.mock.calls.find(c=>c.arguments[1]?.isKinematic()).result
        const expectedHalf=[16.6,24,11.6].map(value=>Math.fround(value*percent/100))
        assert.deepEqual(new Vector3().copy(hammer.halfExtents()).toArray(),expectedHalf)
        assert.equal(hammer.translationWrtParent().y,expectedHalf[1])
        colliders.mock.resetCalls()
        world.update(clip.impact)
        const whole=new Box3().setFromObject(pawn,true)
        const assembled=new Box3().setFromObject(target.chips,true)
        close(assembled.min,whole.min)
        close(assembled.max,whole.max)
        assert.ok(Math.abs(whole.getSize(new Vector3()).y*1000-59*percent/100)<.001)
        for(const [i,{pivot,node,shape}] of target.parts.entries()){
          const source=doc.nodes.find(n=>n.name===node.name)
          const expected=new Vector3().fromArray(source.translation).multiplyScalar(percent/100)
          close(pivot.clone().multiplyScalar(.001),expected)
          close(node.position,pawn.localToWorld(expected.add(pawn.children[0].position)))
          const hull=new Box3().setFromArray(shape.shape.vertices)
          const layers=new Box3()
          for(const geometry of [swept[i].skin,swept[i].cut]){
            geometry.computeBoundingBox()
            layers.union(geometry.boundingBox)
          }
          for(const key of ['min','max'])close(hull[key].multiplyScalar(.001),layers[key].multiplyScalar(.001))
        }
      }finally{
        world.dispose()
        for(const part of swept){part.skin.dispose();part.cut.dispose()}
        target.dispose()
        pieces.dispose(new Group())
      }
    }
  }finally{
    scale.percent.p=original
  }
})
