import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { hash } from './contract.mjs'

const [, , run, prefix = 'c', reference = 'seat-web'] = process.argv
for (const name of [run, prefix, reference]) assert.match(name ?? '', /^[\w-]+$/)
const out = new URL('../../validation/latest/king-4d/', import.meta.url)
const proof = new URL('../../artifacts/king-4d/', import.meta.url)
const report = JSON.parse(await readFile(new URL(run + '/measurements.json', proof)))
assert.equal(report.results.length, 44)
assert.deepEqual(report.errors, [])
const cases = new Set()
for (const row of report.results) {
  assert.equal(row.poses.length, row.rigs)
  assert.equal(row.samples.length, 240)
  assert.ok(row.poses.every((p) => p.motion > 0.0001 && p.replayError < 1e-6))
  cases.add([row.tier, row.mode, row.camera, row.quality].join('/'))
}
assert.equal(cases.size, 44)
const tiers = [12, 16, 20]
const sizes = {}
for (const n of tiers) {
  assert.equal(hash(await readFile(new URL(n + '/board.html', out))), report.files[n].sha256)
  sizes[n] = JSON.parse(await readFile(new URL(n + '/sizes.json', out)))
}
const views = {
  '0437-full-45': 'Ngồi · 45°',
  '0437-full-90': 'Ngồi · nghiêng',
  '0437-full-grip': 'Tay vịn',
  '0480-full-90': 'Đứng lên',
  '1000-full-270': 'Nếp choàng',
  '1000-full-handR': 'Chuôi kiếm',
  '0000-full-0': 'Chính diện',
  '0000-full-180': 'Lưng',
  '0183-full-cuffR': 'Ống tay',
  '0683-full-45': 'Bước chân',
}
for (const key of Object.keys(views)) {
  for (const n of ['4C', ...tiers]) {
    const path = (n === '4C' ? '../king-4c/' + reference : prefix + n) + '/' + key + '.png'
    await readFile(new URL(path, proof))
  }
}
const template = await readFile(new URL('../study/king-results.html', import.meta.url), 'utf8')
const data = { run, prefix, reference, sizes, views, ...report }
await writeFile(
  new URL('index.html', out),
  template.replace(
    '<!-- data -->',
    () =>
      '<script type="application/json" id="data">' +
      JSON.stringify(data).replaceAll('<', '\\u003c') +
      '</script>',
  ),
)
