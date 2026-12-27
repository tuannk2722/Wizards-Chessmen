// King M2. Keep the reviewed 4D/6C library byte-for-byte under 20/.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import validator from 'gltf-validator'
import { hash, unpack } from './glb.mjs'
import { extract } from './clip-pack.mjs'

const src = new URL('../../assets/characters/king/', import.meta.url)
const dir = new URL('../../assets/animations/humanoid/king/', import.meta.url)
const archive = new URL('20/', dir)
const lock = JSON.parse(await readFile(new URL('runtime.json', src)))
assert.equal(lock.stage, 'M2')
assert.equal(lock.status, 'approved')

async function checked(base, file, expected) {
  const bytes = await readFile(new URL(file, base))
  assert.equal(hash(bytes), expected, file)
  return bytes
}

async function validate(model, old) {
  const { issues } = await validator.validateBytes(model)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 3)))
  const { doc, view } = unpack(model)
  const original = unpack(old)
  assert.equal(hash(model.subarray(28 + model.readUInt32LE(12))), lock.geometry)
  assert.deepEqual(doc.materials.map(m => m.name), lock.variants)
  assert.deepEqual(doc.extensions.KHR_materials_variants.variants.map(v => v.name), lock.variants)
  assert.deepEqual(Object.fromEntries(doc.meshes.map(m => [m.name,
    doc.accessors[m.primitives[0].indices].count / 3])), lock.triangles)
  function skeleton({ doc, view }) {
    const [skin] = doc.skins
    assert.equal(skin.joints.length, lock.bones)
    return [hash(view(doc.accessors[skin.inverseBindMatrices].bufferView)), skin.joints.map(i => {
      const { name, children } = doc.nodes[i]
      return [name, children?.map(j => doc.nodes[j].name)]
    })]
  }
  assert.deepEqual(skeleton({ doc, view }), skeleton(original))
}

const labels = { Walk:'Đi 60 mm', TurnLeft:'Quay trái', TurnRight:'Quay phải',
  Posture:'Ngồi và đứng lên', Handle:'Nắm chuôi kiếm', Stand:'Đứng nghỉ' }
const info = bytes => ({ bytes:bytes.length, sha256:hash(bytes) })
function clipsFrom(stage, ranges, walk) {
  const clips = {}, files = new Map()
  for (const [name, label] of Object.entries(labels)) {
    const [start, end] = ranges[name === 'Stand' ? 'Idle' : name]
    const duration = (end - start) / 30
    const group = name === 'Handle' ? 'Interaction' : ['Stand','Posture'].includes(name) ? 'Posture' : 'Locomotion'
    const entry = name === 'Handle' ? 'Handle' : name === 'Posture' ? 'Seated' : 'Stand'
    const root = [0, name === 'Posture' ? -29.45 : 0, 0, 0]
    const yaw = { TurnLeft:90, TurnRight:-90 }[name] ?? 0
    const file = group + '/' + name + '.json.gz'
    const bytes = extract(stage, 'AN_King_' + name, start, end)
    clips[name] = { group, label, start, end, duration, entry, exit:entry, loop:name === 'Stand',
      markers:name === 'Walk' ? walk.markers : [{frame:0, seconds:0, name:'Start'},
        {frame:end-start, seconds:duration, name:'End'}],
      rootMmDeg:name === 'Walk' ? walk.rootMmDeg : [root, [0,root[1],0,yaw]], file, ...info(bytes) }
    files.set(file, bytes)
  }
  return { clips, files }
}

export async function kingRuntime({ props = false } = {}) {
  const manifest = JSON.parse(await checked(dir, 'manifest.json', lock.sha256['manifest.json']))
  assert.equal(manifest.level, 'M2')
  assert.equal(manifest.piece, 'king')
  assert.equal(manifest.fps, 30)
  assert.deepEqual(Object.keys(manifest.clips), Object.keys(labels))
  const model = await checked(dir, 'model.glb', lock.sha256['model.glb'])
  assert.deepEqual(info(model), manifest.model)
  const data = { model:model.toString('base64') }
  if (props) data.stage = (await checked(dir, 'stage.glb', lock.sha256['stage.glb'])).toString('base64')
  for (const [name, item] of Object.entries(manifest.clips)) {
    assert.equal(item.file, item.group + '/' + name + '.json.gz')
    const bytes = await checked(dir, item.file, item.sha256)
    assert.equal(JSON.parse(gunzipSync(bytes)).name, 'AN_King_' + name)
    data[name] = bytes.toString('base64')
  }
  return { manifest, data }
}

async function preserve(base, file, bytes) {
  const url = new URL(file, base)
  await mkdir(new URL('.', url), { recursive:true })
  try { await writeFile(url, bytes, { flag:'wx' }) }
  catch (e) {
    if (e.code !== 'EEXIST') throw e
    await checked(base, file, hash(bytes))
  }
}

async function publish(take, dry) {
  assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
  const folder = new URL('../../artifacts/royal-m2/' + take + '/king/', import.meta.url)
  const previous = new Map()
  for (const [file, sha] of Object.entries(lock.reference)) previous.set(file, await checked(dir, file, sha))
  const old = JSON.parse(previous.get('manifest.json'))
  const model = await checked(folder, 'model.glb', lock.sha256['model.glb'])
  await validate(model, previous.get('model.glb'))
  const stage = await checked(folder, 'stage.glb', lock.sha256['stage.glb'])
  const meta = JSON.parse(await readFile(new URL('preview.json', folder)))
  const { clips, files } = clipsFrom(unpack(stage), meta.ranges, old.clips.Walk)
  const blend = await checked(folder, 'preview.blend', lock.sha256['runtime.blend'])
  const manifest = Buffer.from(JSON.stringify({piece:'king', level:'M2', fps:30, blend:hash(blend),
    glb:hash(model), model:info(model), stage:info(stage), clips}, null, 2))
  if (dry) return console.log('manifest', hash(manifest))
  assert.equal(hash(manifest), lock.sha256['manifest.json'])
  for (const [file, bytes] of previous) await preserve(archive, file, bytes)
  for (const file of ['ivory.png','normal.png','roughness.png']) {
    const path = 'textures/' + file
    await preserve(src, path, await checked(folder, path, lock.sha256[file]))
  }
  await preserve(src, 'runtime.blend', blend)
  await preserve(dir, 'stage.glb', stage)
  files.set('model.glb', model)
  files.set('manifest.json', manifest)
  for (const [file, bytes] of files) await preserve(dir, previous.has(file) ? file+'.pending' : file, bytes)
  try {
    for (const file of files.keys()) if (previous.has(file))
      await rename(new URL(file+'.pending',dir), new URL(file,dir))
    await kingRuntime({props:true})
  } catch (err) {
    for (const [file, bytes] of previous) await writeFile(new URL(file,dir), bytes)
    throw err
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await checked(src, 'model.blend', lock.source)
  await checked(src, 'animation.blend', lock.author)
  if (process.argv[2] === '--prepare') await publish(process.argv[3], true)
  else {
    if (process.argv[2] === '--publish') await publish(process.argv[3], false)
    else assert.equal(process.argv.length, 2)
    const { manifest } = await kingRuntime({props:true})
    for (const [file, sha] of Object.entries(lock.reference)) await checked(archive, file, sha)
    for (const [file, sha] of Object.entries(lock.sha256))
      if (file.endsWith('.png') || file.endsWith('.blend'))
        await checked(src, file.endsWith('.png') ? 'textures/'+file : file, sha)
    await validate(await readFile(new URL('model.glb',dir)), await readFile(new URL('model.glb',archive)))
    console.log('King M2', manifest.model, Object.keys(manifest.clips).length, 'clips')
  }
}
