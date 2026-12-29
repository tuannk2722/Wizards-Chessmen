import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, Vector3} from 'three'
import {center} from '../game/marks.ts'
import {createShot} from '../game/shot.ts'
import headings from '../../assets/animations/scale-knight.json' with {type:'json'}
const straight=headings.straight.find(c=>c.knightYaw===123)

function setup(pieces=[]) {
  const camera=new PerspectiveCamera(34,1.5,.01,4)
  camera.position.set(.6,1,.7)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  return {camera,pieces,subjects:[figure(0,-.069),figure(0,0)],obstructing:new Set(),impactTime:4,
    attacker:new Vector3(0,0,-.069),target:new Vector3(),point:new Vector3(.017,.035,-.003),
    bounds:new Box3(new Vector3(-.026,0,-.026),new Vector3(.026,.08,.026))}
}
function figure(x,z,width=.018,height=.08) {
  const root=new Group(), layer=new Group()
  const mesh=new Mesh(new BoxGeometry(width,height,width),new MeshBasicMaterial())
  mesh.position.y=height/2
  mesh.castShadow=true
  layer.add(mesh)
  root.position.set(x,0,z)
  root.add(layer)
  return root
}

test('CAM-04 · Ignore distant quadrants, avoid a nested mesh, lift only when surrounded',()=>{
  const cross=d=>[[d,0],[-d,0],[0,d],[0,-d]].map(([x,z])=>figure(x,z,.012,.04))
  const clean=createShot(setup(cross(.22)))
  assert.equal(clean.elevation,28)
  const near=figure(.075,.09,.018,.085)
  const avoiding=createShot(setup([near]))
  avoiding.update(4,8,true)
  assert.ok(avoiding.elevation>clean.elevation)
  assert.ok(avoiding.shadow(near))
  assert.ok(createShot(setup(cross(.07))).elevation>=50)
  const crowded=setup([...cross(.07),figure(.04,.04,.08,.24)])
  assert.equal(createShot(crowded).update(4,8,true),crowded.camera)
})

test('ANIM-11 · Only obscure the blocking instance and restore all of its layers',()=>{
  const obstacle=figure(.05,.036,.08,.16)
  const mesh=obstacle.children[0].children[0]
  const original=mesh.material
  const layered=new Mesh(mesh.geometry,mesh.geometry.groups.map(()=>original))
  obstacle.add(layered)
  const other=obstacle.clone()
  other.position.set(-.15,0,-.21)
  const shot=createShot(setup([obstacle,other]))
  shot.update(.075,8,true)
  assert.ok(mesh.material.opacity>.21 && mesh.material.opacity<1)
  shot.update(4,8,true)
  assert.equal(shot.shadow(obstacle),false)
  assert.ok(Math.abs(mesh.material.opacity-.21)<1e-6)
  assert.equal(layered.material[0].opacity,mesh.material.opacity)
  assert.equal(mesh.material.depthWrite,false)
  assert.equal(mesh.castShadow,false)
  assert.equal(other.children[0].children[0].material,original)
  assert.equal(original.opacity,1)
  assert.equal(original.depthWrite,true)
  shot.restore()
  assert.equal(mesh.material,original)
  assert.equal(layered.material[0],original)
  assert.ok(mesh.castShadow)
  assert.equal(layered.castShadow,false)

  const config=setup([obstacle])
  config.obstructing.add(obstacle)
  const hidden=createShot(config)
  assert.equal(hidden.update(4,8,false),config.camera)
  assert.equal(obstacle.visible,false)
  assert.equal(hidden.shadow(obstacle),false)
  hidden.restore()
  assert.ok(obstacle.visible && mesh.castShadow && hidden.shadow(obstacle))
})

test('CAM-03, CAM-05 · Keep the full approach in view and return to the same projection',()=>{
  for (const camera of [new OrthographicCamera(-.6,.6,.4,-.4,.01,4),new PerspectiveCamera(35,1.5,.01,4)]) {
    if (camera.isPerspectiveCamera) camera.setViewOffset(1200,800,0,-15,1200,800)
    for (const elevation of [30,63,89.99]) {
      camera.position.setFromSphericalCoords(1.8,(90-elevation)*Math.PI/180,Math.PI)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      const projection=camera.projectionMatrix.clone()
      for (const [a,b] of [['b8','e5'],['a1','h8'],['a8','h1'],['a1','a8'],['a8','b8']]) {
        const start=center(a),target=center(b)
        const axis=target.clone().sub(start).normalize()
        const attacker=target.clone().addScaledVector(axis,-.069)
        const point=target.clone().setY(.05)
        const subjects=[figure(start.x,start.z,.04,.09),figure(target.x,target.z,.05,.094)]
        const shot=createShot({...setup(),camera,subjects,attacker,target,point})
        const side=eye=>axis.clone().cross(eye.position.clone().sub(attacker)).y
        assert.equal(shot.update(0,8,true),camera)
        for (let i=1;i<480;i++) {
          const t=i/60
          const q=start.clone().lerp(attacker,Math.min(1,Math.max(0,(t-.21)/1.31)))
          subjects[0].position.copy(q)
          const view=shot.update(t,8,true)
          assert.ok(side(view)*side(camera)>-1e-10)
          for (const pos of [q,target]) for (const y of [0,.09]) {
            const p=pos.clone().setY(y).project(view)
            assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1,`${a}${b} at ${t}`)
          }
        }
        assert.equal(shot.update(8,8,true),camera)
        assert.equal(shot.restore(),camera)
        assert.ok(camera.projectionMatrix.equals(projection))
      }
    }
  }
})

test('CAM-03 · Limit entry and return speed for close attacks and follow the wind-up',()=>{
  for(const side of [-1,1])for(const y of [1,5000]){
    const config=setup()
    config.camera.position.set(.1*side,y,-1)
    config.camera.lookAt(0,0,0)
    config.camera.updateMatrixWorld()
    const visibility=straight.visibility
    const shot=createShot({...config,approachTime:.4,impactTime:2.73,visibility})
    assert.equal(Math.sign(shot.angle),side)
    const last=config.camera.quaternion.clone()
    for(let i=1;i<=840;i++){
      const view=shot.update(i/120,7,true)
      assert.ok(last.angleTo(view.quaternion)*120<Math.PI)
      last.copy(view.quaternion)
    }
    shot.restore()
  }
  const obstacle=figure(.05,.036,.08,.16)
  const config=setup([obstacle])
  config.obstructing.add(obstacle)
  config.windows=new Map([[obstacle,[3.9,4.2]]])
  const shot=createShot({...config,visibility:straight.visibility})
  shot.update(3.6,8,true)
  assert.ok(obstacle.visible && !shot.shadow(obstacle))
  shot.update(4,8,true)
  assert.equal(obstacle.visible,false)
  shot.restore()
  assert.ok(obstacle.visible)
})

test('UX-05 · A drag during pause takes over at the current shot, without changing player presets',()=>{
  const config=setup(), shot=createShot(config)
  const before=config.camera.matrixWorld.clone()
  const view=shot.update(3,8,true), eye=view.position.clone()
  assert.ok(shot.drag(12,-8) && shot.zoom(1.2))
  assert.ok(eye.distanceTo(view.position)>.001)
  const manual=view.matrixWorld.clone()
  assert.ok(shot.update(4,8,true).matrixWorld.equals(manual))
  assert.ok(config.camera.matrixWorld.equals(before))
  const next=config.camera.clone()
  shot.release(next)
  assert.equal(shot.update(5,8,true),next)
  assert.equal(shot.drag(12,-8),false)
  assert.equal(shot.restore(),next)
})
