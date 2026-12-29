import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three'
import { measureRest, restLimits } from '../scripts/motion-metrics.mjs'
import { Match } from '../game/match.ts'
import { planMotion } from '../game/motion.ts'
import { cell } from '../game/dimensions.ts'
import metrics from '../game/motionMetrics.json' with {type:'json'}

test('Measure transformed vertices of all layers, including asymmetric props',()=>{
  const root=new Group()
  function add(points){
    const geo=new BufferGeometry()
    geo.setAttribute('position',new Float32BufferAttribute(points,3))
    root.add(new Mesh(geo))
  }
  add([-3,0,0, 3,5,0, 0,0,-4])
  add([0,0,4, 2,2,3, -1,2,3])
  root.scale.setScalar(.002)
  const actual=measureRest(root)
  // The AABB corner (6, 8) doesn't exist. The longest radius and the
  // furthest point on the diagonal belong to different vertices.
  assert.deepEqual(restLimits(actual),{x:6,z:8,d:10,r:8,h:10,turned:11.4})
  root.position.z=.001
  assert.throws(()=>measureRest(root))
})

test('Turned reach is rounded after projecting the unrounded radius',()=>{
  const limits=restLimits({x:10.01,z:10.09,d:15.01,r:11.01,h:55.01})
  assert.deepEqual(limits,{x:10.1,z:10.1,d:15.1,r:11.1,h:55.1,turned:15.6})
})

test('A turned queen leaving the last rank clears the king using the measured radial projection',()=>{
  const game=new Match('3Q4/3K4/k7/8/8/8/8/8 w - - 0 1')
  const tx=game.commit(game.position,{from:'d8',to:'c7'})
  const plan=planMotion(tx)
  const {q,k}=metrics.bounds
  const {offset}=plan.shifts.get('d7')
  const clearance=cell*1000+1000*(Math.abs(offset.x)+Math.abs(offset.z))-q.turned-k.d
  assert.ok(Math.abs(clearance-1)<1e-9)
})
