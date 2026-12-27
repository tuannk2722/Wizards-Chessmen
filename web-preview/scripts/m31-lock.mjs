import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { hash } from './glb.mjs'
import source from '../../assets/m31.json' with { type: 'json' }
import lock from '../../assets/m31-70.json' with { type: 'json' }

export { lock, source }
const base = new URL('../../artifacts/m31/', import.meta.url)
assert.equal(source.status, 'approved')
assert.equal(lock.status, 'approved')
assert.equal(lock.sourceTake, source.take)
const reserved = [source.take, source.board, source.pieces, lock.take, lock.measurements]

export function workDir(name) {
  assert.match(name, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
  assert.ok(!reserved.includes(name.toLowerCase()), 'M3.1 đã khóa. Dùng tên lượt mới.')
  return new URL(name + '/', base)
}

async function verify(dir, files) {
  for (const [name, expected] of Object.entries(files)) {
    const file = new URL(name, dir)
    assert.equal(hash(await readFile(file)), expected, file.pathname)
  }
}

async function verifyGame(dir, release, boardHash) {
  await verify(dir, release.sha256)
  const manifest = JSON.parse(await readFile(new URL('manifest.json', dir)))
  const assets = Object.fromEntries(Object.entries(manifest).map(([name, file]) => [name, file.sha256]))
  assert.deepEqual(assets, { ...source.inputs, 'board.glb': boardHash })
  console.log(release.stage, release.take, '✓', new URL('index.html', dir).href)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2)
  assert.ok([0, 1, 3].includes(args.length), 'game:check [lượt [bàn quân]]')
  const [take, board, pieces] = args
  const dir = take ? workDir(take) : new URL(lock.take + '/', base)
  const boardDir = board ? workDir(board) : new URL(source.board + '/', base)
  const piecesDir = pieces ? workDir(pieces) : new URL(source.pieces + '/', base)
  for (const [name, sha] of Object.entries(source.inputs)) {
    await verify(name === 'board.glb' ? boardDir : piecesDir, { [name]: sha })
  }
  if (!take) {
    const original = new URL(source.take + '/', base)
    await verify(original, source.evidence)
    await verifyGame(original, source, source.inputs['board.glb'])
    await verify(dir, lock.evidence)
    await verify(new URL(lock.measurements + '/', base), lock.geometry)
  }
  await verifyGame(dir, lock, lock.sha256['board70.glb'])
}
