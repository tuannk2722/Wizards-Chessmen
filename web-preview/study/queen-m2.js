import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// The character owns the attachment and animation tracks. The prop owns its surface.
export async function attachThrone(root, bytes) {
  const { scene } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const parent = root.getObjectByName('ThroneRoot')
  if (!parent || root.getObjectByName('ThroneMesh')) throw Error('Sai liên kết ngai')
  parent.add(scene.getObjectByName('ThroneMesh'))
}

export async function queenMaterials({ scene, parser }) {
  const key = 'KHR_materials_variants'
  const variants = parser.json.extensions[key].variants
  const library = await parser.getDependencies('material')
  const parts = []
  scene.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return
    const ref = parser.associations.get(mesh)
    const p = parser.json.meshes[ref.meshes].primitives[ref.primitives]
    const choices = {}
    for (const mapping of p.extensions[key].mappings)
      for (const i of mapping.variants) choices[variants[i].name] = library[mapping.material]
    parts.push([mesh, choices])
  })
  return name => {
    for (const [mesh, choices] of parts) {
      if (!choices[name]) throw Error('Thiếu vật liệu ' + name)
      mesh.material = choices[name]
    }
  }
}
