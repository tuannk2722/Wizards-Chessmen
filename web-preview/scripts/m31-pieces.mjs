// Stage locked M2 inputs intact. Only the game samples them into static meshes.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import validator from 'gltf-validator'
import { queenRuntime } from './queen-m2.mjs'
import { kingRuntime } from './king-m2.mjs'
import { hash } from './glb.mjs'
import { workDir } from './m31-lock.mjs'

const take = process.argv[2]
assert.match(take ?? '', /^[a-z][a-z0-9-]{0,30}$/)
const root = new URL('../../', import.meta.url)
const out = workDir(take)
const source = JSON.parse(await readFile(new URL('qa/reduced.json', out)))
const report = {}
async function review(file, bytes, sha) {
  assert.equal(hash(bytes), sha, file)
  if (file.endsWith('.glb')) {
    const { issues } = await validator.validateBytes(bytes)
    assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 4)))
  }
  report[file] = { bytes: bytes.length, sha256: sha }
}
for (const name of ['pawn', 'rook', 'bishop', 'king-chair']) {
  const file = name + '.glb'
  await review(file, await readFile(new URL(file, out)), source[name].sha256)
}
const queen = await queenRuntime()
const king = await kingRuntime()
const knight = JSON.parse(await readFile(new URL('assets/characters/knight/runtime.json', root)))
assert.equal(knight.status, 'approved')
assert.equal(knight.level, 48)
const files = {
  'queen.glb': [Buffer.from(queen.data.model, 'base64'), queen.manifest.glb],
  'throne.glb': [Buffer.from(queen.data.throne, 'base64'), queen.manifest.throne.sha256],
  'king.glb': [Buffer.from(king.data.model, 'base64'), king.manifest.glb],
  'queen.json.gz': [Buffer.from(queen.data.Sit, 'base64'), queen.manifest.clips.Sit.sha256],
  'king.json.gz': [Buffer.from(king.data.Posture, 'base64'), king.manifest.clips.Posture.sha256],
  'knight.glb': [await readFile(new URL('artifacts/knight-runtime/r6/48/knight.glb', root)),
    knight.sha256['knight.glb']]
}
for (const [file, [bytes, sha]] of Object.entries(files)) await review(file, bytes, sha)
for (const [file, [bytes]] of Object.entries(files))
  await writeFile(new URL(file, out), bytes, { flag: 'wx' })
await writeFile(new URL('qa/manifest.json', out), JSON.stringify(report, null, 2), { flag: 'wx' })
console.log(report)
