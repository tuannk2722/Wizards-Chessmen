// Standalone M2 form study. Keep this out of the game and the character catalogue.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { character, checkModel, hash } from './contract.mjs'
import { unpack } from './glb.mjs'

const take = process.argv[2]
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const web = new URL('../', import.meta.url)
const dir = new URL('../artifacts/knight/' + take + '/', web)
const config = await readFile(new URL('../assets/characters/knight/character.json', web))
const spec = character(config, 'knight')
const layers = Object.values(spec.collections).flat()
const { glbSha256, triangles, sizeMm, configSha256, meshes, source, sourceSha256 } =
  JSON.parse(await readFile(new URL('audit.json', dir)))
assert.equal(hash(config), configSha256, 'Rebuild after editing character.json')
assert.equal(source, spec.source)
const pins = await readFile(new URL('../assets/sources/m3b.sha256', web), 'utf8')
assert.ok(pins.split(/\r?\n/).includes(sourceSha256 + '  ' + source.slice('m3b/'.length)))
assert.equal(spec.root, 'KnightRoot')
assert.equal(layers.length, 12)
const bytes = await readFile(new URL('knight.glb', dir))
const { doc } = unpack(bytes)
assert.ok(!doc.images && !doc.textures)
assert.deepEqual(doc.scenes[doc.scene].nodes, [doc.nodes.findIndex(n => n.name === 'KnightRoot')])
const result = await checkModel(bytes, {
  model: 'knight.glb', sha256: glbSha256, triangles, geometry: true, textures: {},
  nodes: { KnightRoot: null, ...Object.fromEntries(layers.map(name => [name, 'KnightRoot'])) },
  layers: Object.fromEntries(layers.map(name => [name, true]))
})
const { scene } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
for (const mesh of scene.getObjectByName(spec.root).children) {
  assert.equal(mesh.geometry.index.count / 3, meshes[mesh.userData.name].triangles)
}
const box = new Box3().setFromObject(scene, true)
const { x, y, z } = box.getSize(new Vector3()).multiplyScalar(1000)
const mm = [x, z, y]
assert.ok(mm.every((n, i) => Math.abs(n - sizeMm[i]) < .001), 'Wrong size ' + mm)
assert.ok(Math.abs(box.min.y) < .000001, 'Wrong floor')

const bundle = await build({
  root: fileURLToPath(web), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/knight.js', formats: ['iife'], name: 'KnightStudy' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const embed = '<script id="model" type="application/octet-stream">' + bytes.toString('base64') + '</script>'
const html = await readFile(new URL('study/knight.html', web), 'utf8')
await writeFile(new URL('validator.json', dir), JSON.stringify({ ...result, mm, glbSha256 }, null, 2), { flag: 'wx' })
await writeFile(new URL('index.html', dir), html.replace('<!-- viewer -->', () => embed + '<script>' + script + '</script>'), { flag: 'wx' })
console.log('Knight', take, triangles, 'triangles', mm, 'mm', result.validator)
