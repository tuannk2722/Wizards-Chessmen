import assert from 'node:assert/strict'

export const work = process.argv[2] === '--6b'
if (work) {
  assert.equal(process.argv.length, 4)
  assert.match(process.argv[3], /^[a-zA-Z0-9_-]+$/)
}
export const dir = new URL('../../artifacts/' + (work ? '6b/' + process.argv[3] : '6a') + '/', import.meta.url)
