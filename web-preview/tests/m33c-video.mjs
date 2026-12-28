// Executed inside Chrome. The real R3F loop advances at 60 Hz, plus exact
// contact samples. Keep GPU readback and extra camera renders out of live QA.
export function capture({q,marker,count,point}){
  const {gl,scene}=probe
  const clock=scene.__r3f.root.getState().clock
  const touch=marker-.0001, hit=marker+1e-7
  const angleKeys=[marker-2,touch,hit,marker+2,marker+5]
  const movie=Array.from({length:count},(_,i)=>i?i/2+1e-7:0)
  const queue=[...new Set([...movie,...angleKeys])].sort((a,b)=>a-b)
  let frame
  clock.getDelta=()=>frame===undefined?0:queue.length?(queue[0]-frame)/30:1/60
  const pending=[],canvas=document.createElement('canvas')
  canvas.width=gl.domElement.width
  canvas.height=gl.domElement.height
  const ctx=canvas.getContext('2d')
  const backdrop=ctx.createRadialGradient(.49*canvas.width,.44*canvas.height,0,
    .49*canvas.width,.44*canvas.height,.7*canvas.width)
  for(const [t,c] of [[0,'#3f5348'],[.35,'#243e35'],[.63,'#112620'],[.94,'#071614']])backdrop.addColorStop(t,c)
  function save(key){
    ctx.fillStyle=backdrop
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(gl.domElement,0,0)
    pending.push(saveImage(key,canvas.toDataURL('image/jpeg',.95).split(',')[1]))
  }
  function triangles(group){
    const xyz=[],v=scene.position.clone()
    group.traverse(mesh=>{
      if(!mesh.isMesh)return
      const {index,attributes}=mesh.geometry
      const n=index?.count??attributes.position.count
      for(let i=0;i<n;i++){
        mesh.getVertexPosition(index?index.getX(i):i,v).applyMatrix4(mesh.matrixWorld).multiplyScalar(1000)
        xyz.push(v.x,v.y,v.z)
      }
    })
    return new Uint8Array(new Float32Array(xyz).buffer).toBase64()
  }
  function extent(group,weapon){
    const v=scene.position.clone()
    let bound=0
    group.traverseVisible(mesh=>{
      if(!mesh.isMesh || (weapon && !mesh.isSkinnedMesh && mesh!==weapon))return
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).project(probe.cam)
        bound=Math.max(bound,Math.abs(v.x),Math.abs(v.y))
      }
    })
    return bound
  }
  probe.capture=({stage,actor,target,pieces,render})=>{
    frame=queue.shift()
    Object.assign(probe.frames.at(-1),{frame,actor:q?extent(stage,actor):extent(actor),target:extent(target)})
    const index=movie.indexOf(frame)
    if(index>=0)save(index)
    if(frame===touch){
      save('touch')
      // The queen has eight co-highest tips. Check the measured one under
      // the sole, not an arbitrary last vertex among them.
      const marker=scene.position.clone().fromArray(point)
      const hit=q?stage.localToWorld(marker):target.localToWorld(marker.multiplyScalar(.001))
      probe.geometry={victim:triangles(target),point:hit.multiplyScalar(1000).toArray()}
    }
    if(frame===hit){
      save('hit')
      probe.geometry.weapon=triangles(actor)
      probe.geometry.chips=triangles(pieces)
      probe.throne=pieces.children.filter(o=>o.name.startsWith('Throne_')).length
    }
    const row=angleKeys.indexOf(frame)
    if(row>=0){
      const center=q?stage.localToWorld(scene.position.clone().set(0,45,38)):probe.victim.position.clone().setY(.071)
      const yaw=q?stage.rotation.y:3*Math.PI/4
      for(const [i,angle] of [0,35,90,180,270].entries()){
        const eye=probe.cam.clone()
        const a=angle*Math.PI/180+yaw
        eye.position.set(.26*Math.sin(a),.077,.26*Math.cos(a)).add(center)
        eye.fov=40
        eye.zoom=1
        eye.updateProjectionMatrix()
        eye.lookAt(center)
        render.call(gl,scene,eye)
        save('view'+(5*row+i))
      }
    }
    if(!queue.length){
      delete probe.capture
      Promise.all(pending).then(()=>probe.saved=true)
    }
  }
}
