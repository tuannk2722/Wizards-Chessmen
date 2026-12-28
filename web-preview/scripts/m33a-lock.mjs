import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import pawn from '../../assets/m33a.json' with { type: 'json' }
import { clip } from '../pawn/attack.ts'
import { hash } from './glb.mjs'
import { lock, source } from './m31-lock.mjs'

const root = new URL('../../artifacts/m33a/', import.meta.url)
assert.equal(pawn.status, 'approved')

export function workDir(take) {
  assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
  assert.notEqual(take, pawn.take, 'M3.3A đã khóa. Dùng tên lượt mới.')
  return new URL(take + '/', root)
}

async function verify(dir, files) {
  for (const [name, expected] of Object.entries(files)) {
    const url = new URL(name, dir)
    assert.equal(hash(await readFile(url)), expected, url.pathname)
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2)
  assert.ok(args.length <= 1, 'pawn:check [lượt]')
  const [take] = args
  const dir = take ? workDir(take) : new URL(pawn.take + '/', root)
  const out = new URL(pawn.run + '/', dir)
  await verify(new URL('../../assets/', import.meta.url), pawn.inputs)
  await verify(dir, pawn.sha256)
  if (!take) {
    await verify(dir, pawn.archive)
    await verify(dir, pawn.evidence)
  }
  const model = JSON.parse(await readFile(new URL('model.json', dir)))
  const manifest = JSON.parse(await readFile(new URL('manifest.json', out)))
  assert.equal(model.level, pawn.triangles)
  assert.equal(model.sha256, pawn.sha256['pawn.glb'])
  assert.deepEqual(clip, pawn.clip)
  assert.deepEqual(manifest.clip, clip)
  assert.equal(manifest.take, take ?? pawn.take)
  assert.equal(manifest.status, take ? 'review' : pawn.status)
  assert.equal(manifest.motion, pawn.sha256[pawn.run + '/motion.json'])
  const files = Object.fromEntries(Object.entries(manifest.files).map(([key, file]) => [key, file.sha256]))
  assert.deepEqual(files, {
    ...source.inputs, 'board.glb': lock.sha256['board70.glb'],
    pawn: model.sha256, chips: pawn.sha256['fracture/chips.glb'], gauge: pawn.sha256['fracture/gauge.glb'],
  })
  // A fresh build keeps its own name and cannot grant itself approval.
  const reference = { ...manifest, status: pawn.status, take: pawn.take }
  assert.equal(hash(Buffer.from(JSON.stringify(reference, null, 2))), pawn.archive[pawn.run + '/manifest.json'])
  console.log(pawn.stage, manifest.take, manifest.status, '✓', new URL('index.html', out).href)
}
