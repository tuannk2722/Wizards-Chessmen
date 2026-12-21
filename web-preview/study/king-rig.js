import * as T from 'three'

// Blender world skin deltas are independent of the glTF joint rest axes.
export function attachRig(model, scene, draw) {
  const probes = JSON.parse(document.getElementById('rig-data').textContent)
  const select = document.getElementById('probe')
  const toggle = document.getElementById('bones')
  const bones = [], rest = new Map()
  const convert = new T.Matrix4().makeRotationX(-Math.PI / 2)
  const inverse = convert.clone().invert()
  scene.updateMatrixWorld(true)
  model.traverse(node => {
    if (!node.isBone) return
    bones.push(node)
    rest.set(node, node.matrixWorld.clone())
  })
  const helper = new T.SkeletonHelper(model)
  helper.material.depthTest = false
  helper.renderOrder = 1
  scene.add(helper)
  const apply = () => {
    const { deltas, bounds } = probes[select.value]
    for (const bone of bones) {
      const local = new T.Matrix4().set(...deltas[bone.name].flat())
      local.premultiply(convert).multiply(inverse).multiply(rest.get(bone))
      local.premultiply(bone.parent.matrixWorld.clone().invert())
      local.decompose(bone.position, bone.quaternion, bone.scale)
      bone.updateWorldMatrix(false, false)
    }
    scene.updateMatrixWorld(true)
    let error = 0
    for (const [name, [lo, hi]] of Object.entries(bounds)) {
      const mesh = model.getObjectByName(name)
      mesh.computeBoundingSphere()
      const box = new T.Box3().setFromObject(mesh, true)
      const expected = [lo[0], lo[2], -hi[1], hi[0], hi[2], -lo[1]]
      const actual = [...box.min, ...box.max]
      error = Math.max(error, ...actual.map((n, i) => Math.abs(1000*n - expected[i])))
    }
    if (!(error < .002)) throw Error('Sai lệch khung bao ' + error + ' mm')
    select.dataset.errorMm = error
    helper.visible = toggle.checked
    draw()
  }
  select.onchange = apply
  toggle.onchange = () => { helper.visible = toggle.checked; draw() }
  apply()
  return () => {
    select.value = 'rest'
    toggle.checked = false
    apply()
  }
}
