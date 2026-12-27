// Publish only the approved Queen, retaining the original 6C comparison and tracks.
import assert from 'node:assert/strict'
import { readFile, writeFile, rename } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import validator from 'gltf-validator'
import { hash, unpack } from './glb.mjs'

const root = new URL('../../', import.meta.url)
const src = new URL('assets/characters/queen/', root)
const dir = new URL('assets/animations/humanoid/queen/', root)
const lock = JSON.parse(await readFile(new URL('runtime.json', src)))
assert.equal(lock.status, 'approved')
assert.equal(lock.stage, 'M2')
const read = (base, file) => readFile(new URL(file, base))
async function checked(base, file, sha) {
  const bytes = await read(base, file)
  assert.equal(hash(bytes), sha, file)
  return bytes
}

async function validate(bytes) {
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 3)))
  return unpack(bytes)
}

async function validateModel(model, throne, old) {
  const { doc, view } = await validate(model)
  const before = unpack(old)
  const prop = await validate(throne)
  assert.deepEqual(prop.doc.meshes.map(m => m.name), ['ThroneMesh'])
  const [p] = prop.doc.meshes[0].primitives
  const chair = before.doc.meshes.find(m => m.name === 'ThroneMesh').primitives[0]
  const payload = (glb, i) => glb.view(glb.doc.accessors[i].bufferView)
  for (const [name, i] of Object.entries(chair.attributes))
    assert.deepEqual(hash(payload(prop, p.attributes[name])), hash(payload(before, i)), name)
  assert.equal(hash(payload(prop, p.indices)), hash(payload(before, chair.indices)))
  assert.equal(doc.skins.length, 1)
  const skin = doc.skins[0]
  assert.equal(skin.joints.length, lock.bones)
  assert.deepEqual(skin.joints.map(i => doc.nodes[i]), before.doc.skins[0].joints.map(i => before.doc.nodes[i]))
  assert.equal(hash(view(doc.accessors[skin.inverseBindMatrices].bufferView)),
    hash(payload(before, before.doc.skins[0].inverseBindMatrices)))
  assert.deepEqual(doc.extensions.KHR_materials_variants.variants.map(v => v.name), lock.variants)
  assert.deepEqual(doc.materials.map(m => m.name), lock.variants)
  const counts = {}
  for (const m of doc.meshes) {
    const [primitive] = m.primitives
    assert.equal(m.primitives.length, 1)
    counts[m.name] = doc.accessors[primitive.indices].count / 3
    assert.deepEqual(m.extras?.targetNames, before.doc.meshes.find(x => x.name === m.name).extras?.targetNames)
  }
  assert.deepEqual(counts, lock.triangles)
  for (const name of ['ThroneRoot','Grip_L','Grip_R']) assert.ok(doc.nodes.some(n => n.name === name))
}

export async function queenRuntime() {
  const manifest = JSON.parse(await read(dir, 'manifest.json'))
  const original = JSON.parse(await checked(dir, 'manifest-20.json', lock.reference['manifest.json']))
  assert.equal(manifest.piece, 'queen')
  assert.equal(manifest.fps, 30)
  assert.equal(manifest.blend, lock.sha256['runtime.blend'])
  assert.equal(manifest.glb, lock.sha256['model.glb'])
  assert.equal(manifest.level, lock.level)
  assert.deepEqual(manifest.clips, original.clips)
  assert.equal(Object.keys(manifest.clips).length, 16)
  const data = {}
  for (const name of ['model','throne']) {
    const bytes = await checked(dir, name + '.glb', lock.sha256[name + '.glb'])
    assert.deepEqual(manifest[name], { bytes:bytes.length, sha256:hash(bytes) })
    data[name] = bytes.toString('base64')
  }
  for (const [name, clip] of Object.entries(original.clips)) {
    assert.match(clip.file, /^[A-Za-z]+\/[A-Za-z]+\.json\.gz$/)
    assert.equal(clip.file, clip.group + '/' + name + '.json.gz')
    const bytes = await checked(dir, clip.file, clip.sha256)
    assert.equal(JSON.parse(gunzipSync(bytes)).name, 'AN_Queen_' + name)
    data[name] = bytes.toString('base64')
  }
  return { manifest, data }
}

// Match the baked Queen surface, including its tangent basis, and the signed 6E motion.
export async function checkQueenAttack(bytes) {
  const { doc, view } = unpack(bytes)
  const model = unpack(await checked(dir, 'model.glb', lock.sha256['model.glb']))
  const payload = i => view(doc.accessors[i].bufferView)
  for (const mesh of model.doc.meshes) {
    const source = mesh.primitives[0]
    const target = doc.meshes.find(m => m.name === mesh.name).primitives[0]
    for (const [key, index] of Object.entries({ ...source.attributes, indices: source.indices })) {
      const other = key === 'indices' ? target.indices : target.attributes[key]
      assert.equal(hash(payload(other)), hash(model.view(model.doc.accessors[index].bufferView)), mesh.name + ' ' + key)
    }
    const { mappings } = target.extensions.KHR_materials_variants
    assert.deepEqual(mappings.map(m => doc.materials[m.material]), model.doc.materials)
  }
  for (const [i, image] of model.doc.images.entries())
    assert.equal(hash(view(doc.images[i].bufferView)), hash(model.view(image.bufferView)))
  const [action] = doc.animations
  assert.equal(action.channels.length, 197)
  const tracks = action.channels.map(({ sampler, target }) => {
    const { input, output } = action.samplers[sampler]
    return [doc.nodes[target.node].name, target.path, hash(payload(input)), hash(payload(output))]
  })
  assert.equal(hash(JSON.stringify(tracks.sort())), lock.attackChannels)
}

async function preserve(base, file, bytes) {
  try {
    await writeFile(new URL(file, base), bytes, { flag: 'wx' })
  } catch (err) {
    if (err.code !== 'EEXIST') throw err
    await checked(base, file, hash(bytes))
  }
}

async function publish(take) {
  assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
  const folder = new URL('artifacts/royal-m2/' + take + '/queen/', root)
  const previous = await checked(dir, 'manifest.json', lock.reference['manifest.json'])
  const original = JSON.parse(previous)
  const old = await checked(dir, 'model.glb', lock.reference['model.glb'])
  const model = await checked(folder, 'model.glb', lock.sha256['model.glb'])
  const throne = await checked(folder, 'throne.glb', lock.sha256['throne.glb'])
  await validateModel(model, throne, old)
  await checked(src, 'model.blend', lock.source)
  await checked(src, 'animation.blend', lock.author)
  for (const entry of Object.values(original.clips)) await checked(dir, entry.file, entry.sha256)
  const blend = await checked(folder, 'preview.blend', lock.sha256['runtime.blend'])
  for (const file of ['ivory.png','roughness.png','normal.png']) {
    const name = 'textures/' + file
    await preserve(src, name, await checked(folder, name, lock.sha256[file]))
  }
  await preserve(src, 'runtime.blend', blend)
  await preserve(dir, 'model-20.glb', old)
  await preserve(dir, 'manifest-20.json', previous)
  await preserve(dir, 'throne.glb', throne)
  const info = b => ({bytes:b.length,sha256:hash(b)})
  const manifest = { piece:'queen', level:lock.level, fps:original.fps, blend:hash(blend),
    glb:hash(model), model:info(model), throne:info(throne), clips:original.clips }
  for (const [file, bytes] of [['model.glb',model],['manifest.json',Buffer.from(JSON.stringify(manifest,null,2))]])
    await preserve(dir, file+'.pending', bytes)
  try {
    for (const file of ['model.glb','manifest.json'])
      await rename(new URL(file+'.pending', dir), new URL(file, dir))
    await queenRuntime()
  } catch (err) {
    await writeFile(new URL('model.glb',dir), old)
    await writeFile(new URL('manifest.json',dir), previous)
    throw err
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv[2] === '--publish') await publish(process.argv[3])
  else assert.equal(process.argv.length, 2)
  const { manifest } = await queenRuntime()
  await checked(src, 'model.blend', lock.source)
  await checked(src, 'animation.blend', lock.author)
  for (const [file, sha] of Object.entries(lock.sha256)) {
    if (file.endsWith('.glb')) continue
    await checked(src, file.endsWith('.png') ? 'textures/'+file : file, sha)
  }
  await validateModel(await read(dir,'model.glb'),await read(dir,'throne.glb'),
    await checked(dir,'model-20.glb',lock.reference['model.glb']))
  console.log('Queen M2', manifest.model, Object.keys(manifest.clips).length, 'clips')
}
