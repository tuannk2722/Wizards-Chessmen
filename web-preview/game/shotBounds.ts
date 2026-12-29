import { Box3, Matrix4, Mesh, SkinnedMesh, Vector3, type Object3D, type PerspectiveCamera } from 'three'

type Volume={node:Object3D,box:Box3}
const cache=new WeakMap<SkinnedMesh,Volume[]>()

// For attached GLTF skins every vertex is a convex combination of points
// transformed by its bones. Enclose the influenced points in each bone's
// local space once, including the corrective morph ranges of these clips.
function boneVolumes(mesh:SkinnedMesh){
  const saved=cache.get(mesh)
  if(saved)return saved
  const {geometry,skeleton,bindMatrix}=mesh
  const {position,skinIndex,skinWeight}=geometry.attributes
  const morphs=geometry.morphAttributes.position??[]
  const boxes=skeleton.bones.map(node=>({node,box:new Box3()}))
  const transforms=skeleton.boneInverses.map(m=>m.clone().multiply(bindMatrix))
  const basePoint=new Vector3(),base=new Vector3(),delta=new Vector3(),lo=new Vector3(),hi=new Vector3()
  for(let i=0;i<position.count;i++){
    base.fromBufferAttribute(position,i)
    for(let j=0;j<4;j++){
      if(!skinWeight.getComponent(i,j))continue
      const k=skinIndex.getComponent(i,j)
      const matrix=transforms[k]
      basePoint.copy(base).applyMatrix4(matrix)
      lo.copy(basePoint)
      hi.copy(basePoint)
      // Each relative target weight is in [0,1]. Bound all combinations,
      // not only the pose at the time the shot happens to be created.
      for(const attr of morphs){
        delta.fromBufferAttribute(attr,i)
        if(geometry.morphTargetsRelative)delta.add(base)
        delta.applyMatrix4(matrix).sub(basePoint)
        lo.x+=Math.min(0,delta.x);hi.x+=Math.max(0,delta.x)
        lo.y+=Math.min(0,delta.y);hi.y+=Math.max(0,delta.y)
        lo.z+=Math.min(0,delta.z);hi.z+=Math.max(0,delta.z)
      }
      boxes[k].box.expandByPoint(lo).expandByPoint(hi)
    }
  }
  const volumes=boxes.filter(v=>!v.box.isEmpty())
  cache.set(mesh,volumes)
  return volumes
}

export function warmShotBounds(...roots:Object3D[]){
  for(const root of roots)root.traverse(node=>{
    if(node instanceof SkinnedMesh)boneVolumes(node)
  })
}

export function shotBounds(subjects:Object3D[]){
  const volumes:Volume[]=[]
  for(const root of subjects)root.traverse(node=>{
    if(node instanceof SkinnedMesh)volumes.push(...boneVolumes(node))
    else if(node instanceof Mesh){
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox()
      volumes.push({node,box:node.geometry.boundingBox})
    }
  })
  const local=new Matrix4(),v=new Vector3()
  return (camera:PerspectiveCamera)=>{
    // Both rigs share one stage, or each piece is a direct board child.
    for(const root of subjects)root.updateWorldMatrix(true,true)
    const m=camera.projectionMatrix.elements
    let fit=1
    for(const {node,box:{min,max}} of volumes){
      local.multiplyMatrices(camera.matrixWorldInverse,node.matrixWorld)
      for(let i=0;i<8;i++){
        v.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z).applyMatrix4(local)
        // Solve |scale * f * coordinate + offset| <= margin * w in clip
        // space, after setting both the blended depth and the optical shift.
        const w=.98*(m[11]*v.z+m[15])
        const x=m[0]*v.x,y=m[5]*v.y
        if(x)fit=Math.min(fit,(w-Math.sign(x)*(m[8]*v.z+m[12]))/Math.abs(x))
        if(y)fit=Math.min(fit,(w-Math.sign(y)*(m[9]*v.z+m[13]))/Math.abs(y))
      }
    }
    return fit
  }
}
