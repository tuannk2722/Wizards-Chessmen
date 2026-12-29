import * as T from 'three'

// One fixed directional light, PCF, opaque stone. Draw stationary figures
// first, then restore just their depth before the moving layers each frame.
// Layer 1 is private to the shadow camera. Picking and colour use layer 0.
const layer=1
export function shadowCache(){
  const root=new T.Group(),fixed=new T.Group()
  root.name='Static shadows'
  const boundary=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial())
  boundary.geometry.setAttribute('position',new T.Float32BufferAttribute([],3))
  boundary.castShadow=true
  boundary.frustumCulled=false
  boundary.layers.set(layer)
  root.add(fixed,boundary)
  root.visible=false
  const sources=new Map<T.Mesh,T.Mesh>()
  const enabled=new Set<T.Object3D>()
  let saved:T.WebGLRenderTarget|undefined
  let valid=false

  boundary.onBeforeShadow=renderer=>{
    const target=renderer.getRenderTarget()!
    const depth=target.depthTexture!
    if(!saved){
      saved=new T.WebGLRenderTarget(target.width,target.height,{
        depthTexture:new T.DepthTexture(target.width,target.height,T.UnsignedIntType)
      })
    }
    renderer.initRenderTarget(saved)
    try{
      if(valid)renderer.copyTextureToTexture(saved.depthTexture!,depth)
      else renderer.copyTextureToTexture(depth,saved.depthTexture!)
    }finally{renderer.setRenderTarget(target)}
    valid=true
  }

  function begin(light:T.DirectionalLight,men:T.Group,from:string,canvas:HTMLCanvasElement){
    valid=false
    for(const figure of men.children){
      if(figure.userData.square===from || !figure.visible)continue
      for(const mesh of figure.children){
        if(!(mesh instanceof T.Mesh) || mesh instanceof T.SkinnedMesh || !mesh.castShadow)continue
        const copy=new T.Mesh(mesh.geometry,mesh.material)
        copy.castShadow=true
        copy.layers.set(layer)
        copy.matrixAutoUpdate=false
        fixed.add(copy)
        sources.set(mesh,copy)
      }
    }
    root.visible=true
    const camera=light.shadow.camera
    const previous=camera.layers.mask
    camera.layers.set(layer)
    const invalidate=()=>{valid=false}
    canvas.addEventListener('webglcontextrestored',invalidate)
    return ()=>{
      canvas.removeEventListener('webglcontextrestored',invalidate)
      root.visible=false
      camera.layers.mask=previous
      for(const node of enabled)node.layers.disable(layer)
      enabled.clear()
      fixed.clear()
      sources.clear()
      valid=false
    }
  }
  function update(scene:T.Scene,men:T.Group){
    if(!root.visible)return
    // A neighbour can turn, make room, or become translucent after the
    // transaction starts. Once it changes, draw it live for this entire ply.
    men.updateWorldMatrix(true,true)
    const check=valid
    for(const [mesh,copy] of sources){
      if(!mesh.castShadow || !mesh.visible || !mesh.parent?.visible ||
          (check && !copy.matrix.equals(mesh.matrixWorld))){
        sources.delete(mesh)
        fixed.remove(copy)
        valid=false
      }else copy.matrix.copy(mesh.matrixWorld)
    }
    fixed.visible=!valid
    scene.traverseVisible(node=>{
      if(!node.castShadow || node.layers.isEnabled(layer) || sources.has(node as T.Mesh))return
      node.layers.enable(layer)
      enabled.add(node)
    })
  }
  function dispose(){
    saved?.dispose()
    saved=undefined
    valid=false
    boundary.geometry.dispose()
    boundary.material.dispose()
  }
  return {root,begin,update,dispose}
}
