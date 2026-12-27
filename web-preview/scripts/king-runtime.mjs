import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { checkKingMotion, hash } from './contract.mjs'

const root = new URL('../', import.meta.url)
const qa = new URL('../validation/latest/', root)
const queen = JSON.parse(await readFile(new URL('../assets/characters/queen/runtime-3b5.json', root)))
const html = await readFile(new URL('study/king-runtime.html', root), 'utf8')
const bundle = await build({
  root: fileURLToPath(root),
  configFile: false,
  publicDir: false,
  build: { write: false, lib: { entry: 'study/king-runtime.js', formats: ['iife'], name: 'KingRuntime' } },
})
const script = bundle[0].output[0].code.replaceAll('</script', '<\\/script')
const props = ['SwordMesh', 'ScabbardMesh', 'KingThroneMesh']
for (const tier of [12, 16, 20]) {
  const dir = new URL('king-4d/' + tier + '/', qa)
  const read = (name) => readFile(new URL(name, dir))
  const report = JSON.parse(await read('motion.json'))
  const counts = JSON.parse(await read('triangles.json'))
  const king = await read('motion.glb')
  const lock = tier === 20
    ? JSON.parse(await readFile(new URL('../assets/characters/king/runtime-4d.json', root)))
    : null
  const doc = checkKingMotion(king, report, tier, counts, lock)
  const sizes = {}
  let total = 0
  for (const mesh of doc.meshes) {
    const accessors = new Set()
    let triangles = 0
    for (const p of mesh.primitives) {
      triangles += doc.accessors[p.indices].count / 3
      for (const a of [
        p.indices,
        ...Object.values(p.attributes),
        ...(p.targets ?? []).flatMap(Object.values),
      ])
        accessors.add(a)
    }
    assert.equal(triangles, counts[mesh.name])
    if (!props.includes(mesh.name)) total += triangles
    const views = new Set(
      [...accessors].flatMap((a) => {
        const { bufferView, sparse } = doc.accessors[a]
        return [bufferView, sparse?.indices.bufferView, sparse?.values.bufferView].filter(
          (i) => i !== undefined,
        )
      }),
    )
    sizes[mesh.name] = {
      triangles,
      bytes: [...views].reduce((n, i) => n + doc.bufferViews[i].byteLength, 0),
    }
  }
  assert.ok(Math.abs(total - tier * 1000) <= 4)
  await writeFile(new URL('sizes.json', dir), JSON.stringify({ total, glb: king.length, sizes }, null, 2))
  const data = { king }
  for (const name of ['20-arm', 'pawn', 'rook', 'bishop', 'knight']) {
    const bytes = await readFile(new URL('queen-runtime/' + name + '.glb', qa))
    if (name === '20-arm') assert.equal(hash(bytes), queen.sha256['20-arm.glb'])
    data[name === '20-arm' ? 'queen' : name] = bytes
  }
  const assets = Object.entries(data)
    .map(
      ([key, value]) =>
        '<script type="application/octet-stream" id="' +
        key +
        '">' +
        value.toString('base64') +
        '</script>',
    )
    .join('')
  await writeFile(
    new URL('board.html', dir),
    html
      .replaceAll('{{tier}}', tier)
      .replace('<!-- bundle -->', () => assets + '<script>' + script + '</script>'),
  )
}
