import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { hash } from './glb.mjs'
import lock from '../../assets/animations/m2.json' with { type: 'json' }

const base = new URL('../../artifacts/m2/', import.meta.url)
assert.equal(lock.status, 'approved')

// The capture tests write screenshots and reports, even in test mode.
export function m2WorkDir(take) {
  assert.match(take, /^[\w-]+$/)
  assert.notEqual(take.toLowerCase(), lock.take.toLowerCase(), 'M2 đã khóa. Dùng tên lượt mới.')
  return new URL(take + '/', base)
}

async function verify(dir, files) {
  for (const [name, sha] of Object.entries(files)) {
    const file = new URL(name, dir)
    assert.equal(hash(await readFile(file)), sha, file.pathname)
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  assert.ok(process.argv.length <= 3)
  const take = process.argv[2]
  const dir = take ? m2WorkDir(take) : new URL(lock.take + '/', base)
  await verify(dir, lock.sha256)
  // Blender project metadata and playback timings belong to the original capture.
  if (!take) await verify(dir, lock.evidence)
  const manifest = JSON.parse(await readFile(new URL('demo/manifest.json', dir)))
  assert.equal(manifest.move, lock.move)
  await verify(base, {
    '../6e/m2/motion.glb': manifest.queen,
    '../knight-runtime/r6/48/knight.glb': manifest.knight
  })
  console.log('M2', lock.move, take ?? lock.take, '✓', new URL('demo/index.html', dir).href)
}
