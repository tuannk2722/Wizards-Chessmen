import * as T from 'three'
import { clip } from '../pawn/attack.ts'

// Match the grain and core colours in the locked M3.3A review.
export function freshStone() {
  const n=512, pixels=new Uint8Array(n*n*4)
  let seed=33
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<n*n;i++){
    const x=i%n, y=Math.floor(i/n)
    const vein=Math.sin(.2*x+.43*y+3*Math.sin(x*.15)+noise()*2)
    const value=205+32*(noise()-.5)+35*(noise()-.5)+12*vein
    pixels.set([value,value,value,255],4*i)
  }
  const map=new T.DataTexture(pixels,n,n)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return new T.MeshStandardMaterial({name:'Fresh',roughness:.94,map,bumpMap:map,bumpScale:.00048})
}

// Batch the study's 84 dust sprites into three independently timed bursts.
export function pawnDust(stage:T.Group){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const c=canvas.getContext('2d')!,g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.5,'#ffffff70');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  const map=new T.CanvasTexture(canvas)
  const plane=new T.PlaneGeometry(.001,.001), particle=new T.Object3D()
  const clouds=[[clip.launch,12,18],[clip.impact,7,26],[clip.land,18,40]].map(([from,length,count],j)=>{
    const cloud=new T.InstancedMesh(plane,new T.MeshBasicMaterial({
      map,depthWrite:false,transparent:true,color:j===1?0xb87e60:0xe1cba4
    }),count)
    cloud.frustumCulled=false
    stage.add(cloud)
    return {cloud,from,length}
  })
  const grit=new T.InstancedMesh(new T.TetrahedronGeometry(.001),
    new T.MeshStandardMaterial({color:0xc9a17c,roughness:.85}),36)
  grit.frustumCulled=false
  stage.add(grit)
  function update(f:number,h:number,start:T.Vector3,target:T.Vector3,camera:T.Camera){
    particle.quaternion.copy(camera.quaternion)
    clouds.forEach(({cloud,from,length},j)=>{
      const t=(f-from)/length
      cloud.visible=t>0 && t<1
      if(!cloud.visible)return
      cloud.material.opacity=.82*(1-t)**1.6
      for(let i=0;i<cloud.count;i++){
        const a=2.4*i, r=.5+.5*Math.sin(i*728.3)
        const radius=j===2 ? 14+(44+30*r)*(1-(1-t)**6)
          : 7+(j===0?26:65)*(1-(1-t)**3)*(.4+.6*r)
        const size=(j===0?6:j===1?10:21)*(1+t*2)*(.45+r)
        particle.position.set(Math.cos(a)*radius,
          (j===1?h*(1-t):1)+(j===2?6:15)*4*t*(1-t)*r,Math.sin(a)*radius)
          .multiplyScalar(.001).add(j===0?start:target)
        particle.scale.set(size,j===2?size*.38:size,1)
        particle.updateMatrix()
        cloud.setMatrixAt(i,particle.matrix)
      }
      cloud.instanceMatrix.needsUpdate=true
    })
    const t=(f-clip.impact)/clip.fps
    grit.visible=t>0 && t<.55
    if(!grit.visible)return
    for(let i=0;i<grit.count;i++){
      const angle=i*2.4, r=.5+.5*Math.sin(i*128.3)
      const d=9+(22+55*r)*(1-Math.exp(-7*t))
      const y=Math.max(1,h+190*r*t-2100*t*t)
      particle.position.set(d*Math.cos(angle),y,d*Math.sin(angle)).multiplyScalar(.001).add(target)
      particle.rotation.set(i+t*18,angle+t*33,t*16)
      particle.scale.set(1,.6,1.45).multiplyScalar((.6+r)*(1-T.MathUtils.smoothstep(t,.32,.55)))
      particle.updateMatrix()
      grit.setMatrixAt(i,particle.matrix)
    }
    grit.instanceMatrix.needsUpdate=true
  }
  function dispose(){
    for(const mesh of [grit,...clouds.map(c=>c.cloud)]){
      mesh.dispose()
      mesh.material.dispose()
    }
    plane.dispose()
    grit.geometry.dispose()
    map.dispose()
  }
  return {update,dispose}
}
