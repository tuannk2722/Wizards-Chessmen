import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { attack,clip,origin,target } from '../pawn/attack.ts'

// A bevel with a non-symmetric footprint catches a reversed pivot or pitch.
const sole=[new Vector3(0,0,-10),new Vector3(0,.35,-11),new Vector3(0,0,11)]
const axis=new Vector3(0,1,0)
test('PAWN_ATK_01 · giữ mép sau trên bàn và nhấc mép trước',()=>{
  const {pose}=attack(sole,59)
  assert.ok(pose(0).position.equals(origin))
  for(let i=0;i<=clip.launch*8;i++){
    const {position,rotation}=pose(i/8)
    const y=sole.map(p=>p.clone().applyQuaternion(rotation).add(position).y)
    assert.ok(Math.abs(Math.min(...y))<1e-6)
    assert.ok(y[2]>=y[0]-1e-6)
  }
  const up=axis.clone().applyQuaternion(pose(18).rotation)
  assert.ok(Math.abs(up.angleTo(axis)*180/Math.PI-25)<1e-6)
  assert.ok(up.dot(target.clone().sub(origin))<0)
})
test('PAWN_ATK_01 · tiếp xúc theo độ cao, rơi thẳng, hạ đúng tâm và quay về hướng phe',()=>{
  for(const h of [40,55,59,70,80,90]){
    const {pose,peak}=attack(sole,h)
    assert.equal(peak,h+46)
    assert.equal(pose(clip.apex).position.y,peak)
    let speed=0
    for(let i=clip.apex+1;i<=clip.impact;i++){
      const {position,rotation}=pose(i)
      const drop=pose(i-1).position.y-position.y
      assert.ok(drop>speed)
      speed=drop
      assert.ok(position.x===target.x && position.z===target.z)
      assert.ok(axis.clone().applyQuaternion(rotation).distanceTo(axis)<1e-7)
      if(i<clip.impact)assert.ok(position.y>h)
    }
    assert.equal(pose(clip.impact).position.y,h)
    // Guard the last frame of the drop, follow-through and planted recovery.
    assert.ok(speed>16)
    assert.ok(clip.land-clip.impact<=5)
    for(let f=clip.impact;f<clip.land;f+=.5){
      const drop=pose(f).position.y-pose(f+.5).position.y
      assert.ok(drop>h*.07)
    }
    for(let f=clip.land;f<=clip.end;f+=.5)assert.ok(pose(f).position.equals(target))
    assert.ok(pose(clip.end).position.equals(target))
    assert.ok(pose(clip.end).rotation.angleTo(pose(0).rotation)<1e-6)
  }
  assert.throws(()=>attack([],59))
  for(const h of [0,-1,NaN,Infinity])assert.throws(()=>attack(sole,h))
})
