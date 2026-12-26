// Standalone mounted rig review. The static study and its lock stay independent.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import validator from 'gltf-validator'
import { AnimationMixer, Vector3, LoopOnce } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { hash, unpack } from './glb.mjs'

const take = process.argv[2]
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const web = new URL('../', import.meta.url)
const dir = new URL('../artifacts/knight-rig/' + take + '/', web)
const read = async file => JSON.parse(await readFile(new URL(file, dir)))
const bytes = await readFile(new URL('mounted.glb', dir))
const report = await read('preview.json')
const master = await read('master.json')
assert.equal(report.source, 'm3b/centered/knight.blend')
assert.equal(master.source, report.source)
const source = await readFile(new URL('../assets/masters/' + report.source, web))
const pins = await readFile(new URL('../assets/sources/m3b.sha256', web), 'utf8')
assert.ok(pins.split(/\r?\n/).includes(report.sourceSha256 + '  centered/knight.blend'))
assert.equal(hash(source), report.sourceSha256)
assert.equal(master.sourceSha256, report.sourceSha256)
assert.equal(hash(bytes), report.glbSha256)
const { doc } = unpack(bytes)
assert.equal(doc.skins.length, 1)
assert.equal(doc.meshes.length, 12)
assert.equal(doc.animations.length, 1)
assert.equal(doc.skins[0].joints.length, 39)
assert.ok(!doc.nodes.some(n => n.name.startsWith('CTRL_')))
const { issues } = await validator.validateBytes(bytes)
assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 5)))
const { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
const mixer = new AnimationMixer(scene)
const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1)
action.clampWhenFinished = true
action.play()
assert.ok(Math.abs(animations[0].duration - 91/30) < 1e-6)
const meshes = scene.children.filter(m => m.isSkinnedMesh)
assert.equal(meshes.length, 12)
assert.equal(meshes.reduce((n,m) => n + m.geometry.index.count / 3, 0), report.triangles)
for (const mesh of meshes) {
  const { skinWeight, skinIndex } = mesh.geometry.attributes
  const rigid = !mesh.userData.name.startsWith('knight_rider.') && mesh.name !== 'horse'
  for (let i = 0; i < skinWeight.count; i++) {
    let total = 0
    for (let j = 0; j < 4; j++) {
      const weight = skinWeight.getComponent(i, j)
      assert.ok(weight >= 0 && weight <= 1 && skinIndex.getComponent(i, j) < 39)
      total += weight
    }
    assert.ok(Math.abs(total - 1) < 1e-5)
    if (rigid) assert.ok(skinWeight.getX(i) === 1 && skinIndex.getX(i) === skinIndex.getX(0))
  }
}
let maxErrorMm = 0
const checks = await Promise.all(['master','preview'].map(level => read(level+'-checks.json')))
for (const check of checks) assert.deepEqual(check.errors, [])
for (const frame of Object.keys(checks[0].samples)) {
  mixer.setTime(Number(frame)/30)
  scene.updateMatrixWorld(true)
  for (const check of checks) {
    const sample = check.samples[frame]
    assert.equal(Object.keys(sample.bones).length, 39)
    for (const [name,[x,y,z]] of Object.entries(sample.bones)) {
      const p = scene.getObjectByName(name).getWorldPosition(new Vector3()).multiplyScalar(1000)
      maxErrorMm = Math.max(maxErrorMm, p.distanceTo(new Vector3(x,z,-y)))
    }
  }
}
assert.ok(maxErrorMm < .001, 'Bone error in mm ' + maxErrorMm)
// Track both skins near each loaded contact in the equipment bone's
// local frame. Blender's face tests independently check actual contact.
const supports = {}
const rest = checks[1].samples[1].contacts
const probes = []
for (const [pair, {low,high}] of Object.entries(rest)) {
  if (/fabric|sleeve/.test(pair)) continue
  const space = scene.getObjectByName(pair.includes('spear') ? 'Spear' : pair.includes('shield') ? 'Shield' : 'Saddle')
  const target = new Vector3(low[0]+high[0],low[2]+high[2],-low[1]-high[1]).multiplyScalar(.0005)
  supports[pair] = 0
  for (const name of pair.split('/')) {
    const mesh = meshes.find(m => m.userData.name === name)
    const attr = mesh.geometry.attributes.position
    const vertex = new Vector3()
    let distance = Infinity, index = -1
    for (let i = 0; i < attr.count; i++) {
      const d = vertex.fromBufferAttribute(attr,i).distanceToSquared(target)
      if (d < distance) { index = i; distance = d }
    }
    probes.push({mesh,space,pair,index})
  }
}
assert.equal(probes.length,20)
action.reset().play()
let hoofMm = 0
for (let step=2; step<=182; step++) {
  mixer.setTime(step/60)
  scene.updateMatrixWorld(true)
  for (const p of probes) {
    const v = p.mesh.getVertexPosition(p.index, new Vector3())
      .applyMatrix4(p.mesh.matrixWorld).applyMatrix4(p.space.matrixWorld.clone().invert())
    p.start ??= v
    supports[p.pair] = Math.max(supports[p.pair],p.start.distanceTo(v)*1000)
  }
  for (const key of ['Fore_L','Fore_R','Hind_L','Hind_R']) {
    const hoof = scene.getObjectByName('Hoof'+key)
    const now = hoof.getWorldPosition(new Vector3())
    hoof.userData.first ??= now
    hoofMm = Math.max(hoofMm,hoof.userData.first.distanceTo(now)*1000)
  }
}
assert.ok(hoofMm < .001 && Math.max(...Object.values(supports)) < .001, JSON.stringify({hoofMm,supports}))
const bundle = await build({
  root: fileURLToPath(web), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/knight.js', formats: ['iife'], name: 'Mounted' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const embed = '<script id="model" type="application/octet-stream">' + bytes.toString('base64') + '</script>'
const controls = `<section>
<h2>Tư thế <span id="number">F1</span></h2>
<nav><button data-frame="1">Nghỉ</button><button data-frame="31">Tì</button><button data-frame="61">Xoay</button></nav>
<input id="pose" type="range" style="width:100%;margin:12px 0" aria-label="Khung" min="1" max="91" value="1">
<nav><button id="play">Phát</button><select aria-label="Tốc độ" id="speed"><option value="1">1×</option><option value="0.5">0,5×</option></select></nav>
<label><input type="checkbox" id="bones">Hiện xương</label>
</section>`
const html = (await readFile(new URL('study/knight.html', web), 'utf8'))
  .replaceAll('Duyệt hình thể', 'Kiểm rig')
  .replace('<aside>', '<aside>'+controls)
  .replace('</style>', 'aside{padding:14px 18px}section{border-bottom:1px solid var(--line);margin-bottom:12px}aside label{min-height:28px}aside button,aside select{padding:6px 11px}section nav{gap:6px}</style>')
  .replace('<!-- viewer -->', () => embed + '<script>' + script + '</script>')
await writeFile(new URL('index.html', dir), html, {flag:'wx'})
await writeFile(new URL('validation.json', dir), JSON.stringify({issues,maxErrorMm,hoofMm,supports,glbSha256:report.glbSha256},null,2), {flag:'wx'})
console.log(take, 'max mm',maxErrorMm, 'GLB issues',issues.numErrors, issues.numWarnings)
