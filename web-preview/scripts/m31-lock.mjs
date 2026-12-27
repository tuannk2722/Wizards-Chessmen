import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { hash } from './glb.mjs'
import lock from '../../assets/m31.json' with { type: 'json' }

export { lock }
const base = new URL('../../artifacts/m31/', import.meta.url)
assert.equal(lock.status, 'approved')

export function workDir(name) {
  assert.match(name, /^[a-z0-9][a-z0-9_-]{0,40}$/i)
  for (const reserved of [lock.take, lock.board, lock.pieces])
    assert.notEqual(name.toLowerCase(), reserved.toLowerCase(), 'M3.1 đã khóa. Dùng tên lượt mới.')
  return new URL(name + '/', base)
}

async function verify(dir, files) {
  for (const [name, expected] of Object.entries(files)) {
    const file = new URL(name, dir)
    assert.equal(hash(await readFile(file)), expected, file.pathname)
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2)
  assert.ok([0, 1, 3].includes(args.length), 'game:check [lượt [bàn quân]]')
  const [take, board, pieces] = args
  const dir = take ? workDir(take) : new URL(lock.take + '/', base)
  const boardDir = board ? workDir(board) : new URL(lock.board + '/', base)
  const piecesDir = pieces ? workDir(pieces) : new URL(lock.pieces + '/', base)
  await verify(dir, lock.sha256)
  if (!take) await verify(dir, lock.evidence)
  const manifest = JSON.parse(await readFile(new URL('manifest.json', dir)))
  for (const [name, sha] of Object.entries(lock.inputs)) {
    assert.equal(manifest[name].sha256, sha, name)
    await verify(name === 'board.glb' ? boardDir : piecesDir, { [name]: sha })
  }
  console.log(lock.stage, take ?? lock.take, '✓', new URL('index.html', dir).href)
}
