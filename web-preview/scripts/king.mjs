import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { character, checkModel } from './contract.mjs'

const root = new URL('../', import.meta.url)
const dir = new URL('../validation/latest/king-4a/', root)
const report = JSON.parse(await readFile(new URL('export.json', dir)))
const king = character(await readFile(new URL('../assets/characters/king/character.json', root)), 'king')
const results = {}
const embeds = []
for (const key of ['king', 'sword', 'scabbard', 'king_throne']) {
  const spec = key === 'king' ? king : JSON.parse(await readFile(new URL('../assets/props/' + key + '/prop.json', root)))
  const layers = key === 'king' ? Object.values(king.collections).flat() : [spec.name]
  const sockets = key === 'king' ? [] : Object.keys(spec.socketsMm)
  const model = key + '.glb'
  const bytes = await readFile(new URL(model, dir))
  const nodes = Object.fromEntries([...layers, ...sockets].map(n => [n, spec.root]))
  results[key] = await checkModel(bytes, {
    ...report[key], model, geometry: true, textures: {}, nodes: { [spec.root]: null, ...nodes },
    layers: Object.fromEntries(layers.map(n => [n, true]))
  })
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  for (const name of sockets) {
    const [x, y, z] = spec.socketsMm[name]
    const position = gltf.nodes.find(node => node.name === name).translation ?? [0, 0, 0]
    assert.ok([x, z, -y].every((n, i) => Math.abs(n - 1000 * position[i]) < .001), model + ' · ' + name)
  }
  results[key].sha256 = report[key].sha256
  embeds.push('<script type="application/octet-stream" id="glb-' + key + '">' + bytes.toString('base64') + '</script>')
}
const bundle = await build({
  root: fileURLToPath(root), configFile: false, publicDir: false,
  build: { write: false, lib: { entry: 'study/king.js', formats: ['iife'], name: 'KingStudy' } }
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const html = await readFile(new URL('study/king.html', root), 'utf8')
await writeFile(new URL('validator.json', dir), JSON.stringify(results, null, 2))
await writeFile(new URL('index.html', dir), html.replace('<!-- viewer -->', () =>
  embeds.join('\n') + '<script>' + script + '</script>'))
