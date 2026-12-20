import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export async function queenScene(stem) {
  const info = await (await fetch('/' + stem + '.json')).json()
  const { scene: root, animations } = await new GLTFLoader().loadAsync('/' + stem + '.glb')
  const canvas = document.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 0.8)
  const orbit = new OrbitControls(cam, canvas)
  scene.background = new T.Color(0x19292e)
  const key = new T.DirectionalLight(0xfff1de, 2.25),
    rim = new T.DirectionalLight(0xffe5bd, 1.4)
  key.position.set(-0.4, 0.7, 0.46)
  rim.position.set(0.3, 0.12, -0.4)
  scene.add(root, key, rim, new T.HemisphereLight(0xf2faff, 0xc9aaa2, 1.47))
  const skins = []
  root.traverse((o) => {
    if (!o.isMesh) return
    o.frustumCulled = false
    o.material = o.material.clone()
    o.material.color.set(o.isSkinnedMesh ? 0xf6dbac : 0x6aa8ac)
    o.material.roughness = 0.72
    if (o.material.normalMap) o.material.normalScale.setScalar(0.66)
    // The trial bake catches opposing finger surfaces in tight creases.
    // Reconstruct outward tangent Z from RG for the skin preview.
    if (o.name === 'Body' && o.material.normalMap) o.material.defines.USE_PACKED_NORMALMAP = 1
    if (o.isSkinnedMesh) {
      skins.push(o)
      // Keep the small rig palette in vertex uniforms. On the lab GPU, rapid
      // bone texture updates produced spikes despite correct CPU bounds.
      const n = o.skeleton.bones.length
      if (renderer.capabilities.maxVertexUniforms >= n * 4 + 64) {
        o.material.onBeforeCompile = (shader) => {
          shader.uniforms.palette = {
            get value() {
              return o.skeleton.boneMatrices.subarray(0, n * 16)
            },
          }
          shader.vertexShader = shader.vertexShader.replace(
            '#include <skinning_pars_vertex>',
            `
            uniform mat4 bindMatrix, bindMatrixInverse;
            uniform mat4 palette[${n}];
            mat4 getBoneMatrix(const in float i) { return palette[int(i)]; }
          `,
          )
        }
      }
    }
  })
  if (skins.length !== 8) throw Error('Thiếu lớp Hậu')
  const mixer = new T.AnimationMixer(root)
  mixer.clipAction(animations[0]).play()
  return { info, root, renderer, canvas, cam, orbit, skins, scene, mixer, animations }
}
