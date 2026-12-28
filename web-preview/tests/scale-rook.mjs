import assert from 'node:assert/strict'
import { cell } from '../game/dimensions.ts'
import { checkStatic } from './scale-static.mjs'

// Intersect the blade with two horizontal planes in world mm. In r1 the
// sword is part of one mesh, isolated above the hand in the front left.
function swordAngles() {
  function measure(version) {
    const model=window.review[version].create('r','w')
    model.updateMatrixWorld(true)
    const mesh=version==='after'?model.getObjectByName('rook_sword'):model.children[0]
    const indices=mesh.geometry.index.array
    const a=mesh.position.clone(), b=a.clone()
    const vertex=(i,v)=>mesh.getVertexPosition(indices[i],v).applyMatrix4(mesh.matrixWorld).multiplyScalar(1000)
    function section(height) {
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
      for (let i=0;i<indices.length;i++) {
        vertex(i,a)
        vertex(i%3===2?i-2:i+1,b)
        if ((a.y<height)===(b.y<height)) continue
        const {x,z}=a.lerp(b,(height-a.y)/(b.y-a.y))
        if (version==='before' && (x>=-13 || z<=6)) continue
        x0=Math.min(x0,x)
        z0=Math.min(z0,z)
        x1=Math.max(x1,x)
        z1=Math.max(z1,z)
      }
      if (!(x1-x0>1 && x1-x0<6 && z1>z0 && z1-z0<6)) throw Error('Mặt cắt kiếm '+version+' '+height)
      return {x:(x0+x1)/2,y:height,z:(z0+z1)/2,widthMm:x1-x0,depthMm:z1-z0}
    }
    const low=section(62), high=section(82)
    const angle=axis=>Math.atan2(high[axis]-low[axis],high.y-low.y)*180/Math.PI
    return {low,high,pitchDeg:angle('z'),towardShieldDeg:angle('x')}
  }
  return {before:measure('before'),after:measure('after')}
}

await checkStatic({
  mode:'rook',type:'r',caption:'Xe ứng viên',rear:'rookRear63',cutaway:'strap',
  details:['sword','wrist','strap','elbows','rookCuffs','rookHem'],
  async inspect({page,data,body,fabric,show,sheet}) {
    assert.ok(data.soleMinMm.every(y=>Math.abs(y)<.01),JSON.stringify(data.soleMinMm))
    data.blade=await page.evaluate(swordAngles)
    const {pitchDeg,towardShieldDeg}=data.blade.after
    assert.ok(pitchDeg>=10 && pitchDeg<=15 && towardShieldDeg>=9 && towardShieldDeg<=10,JSON.stringify(data.blade))
    for (const section of [data.blade.after.low,data.blade.after.high]) {
      assert.ok(section.depthMm>2*section.widthMm,JSON.stringify(section))
    }
    // Disjoint swept disks guarantee this separation at every pair of yaws.
    const {after}=data.metrics
    data.adjacentMinMm=Object.fromEntries(Object.entries(after).map(([id,m])=>[id,cell*1000-after.r.radius-m.radius]))
    assert.ok(Object.values(data.adjacentMinMm).every(d=>d>0))
    console.log(data.blade,data.adjacentMinMm)
    const dressed=[body,fabric,'rook_bodysleeveL','rook_bodysleeveR']
    await show([...dressed,'rook_sword','rook_shield'])
    await sheet('pose',['shieldArm','blade'])
    await show([body,fabric,'rook_bodysleeveR'])
    await sheet('bare-arm',['armProfile','innerElbow'])
    await show(dressed)
    await sheet('dressed-arm',['armProfile','innerElbow'])
    await show([body,'rook_sword'])
    await sheet('hands',['sword','wrist','elbows','rookCuffs'])
    await show([body,'rook_shield'])
    await sheet('handle',['strap','rookPalm'])
    await show([...dressed,'rook_shield'])
    await sheet('shield',['strap','rookPalm','left','right','89.99','rookCuffs'])
    await show([...dressed,'rook_sword'])
    await sheet('shoulder',['shoulder','shoulderBack','shoulderUnder','armProfile'])
    await sheet('sword',['sword','wrist','elbows','right'])
    await show(dressed)
    await sheet('sleeves',['front','rookCuffs','right','left','under','rookHem'])
  }
})
