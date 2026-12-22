import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const hash = bytes => createHash('sha256').update(bytes).digest('hex')

// The lab exports one embedded BIN chunk. Reject external data and unknown layouts.
export function unpack(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const end = 20 + bytes.readUInt32LE(12)
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON')
  assert.equal(bytes.readUInt32LE(end + 4), 0x004e4942)
  const doc = JSON.parse(bytes.subarray(20, end))
  const bin = bytes.subarray(end + 8)
  assert.equal(bin.length, bytes.readUInt32LE(end))
  assert.equal(doc.buffers.length, 1)
  assert.ok(!doc.buffers[0].uri && bin.length >= doc.buffers[0].byteLength && bin.length - doc.buffers[0].byteLength < 4)
  function view(index) {
    const v = doc.bufferViews[index], offset = v.byteOffset ?? 0
    assert.ok(v.buffer === 0 && offset >= 0 && v.byteLength > 0 && offset + v.byteLength <= doc.buffers[0].byteLength)
    return bin.subarray(offset, offset + v.byteLength)
  }
  return { doc, view }
}

function comparable(bytes) {
  const { doc, view } = unpack(bytes)
  delete doc.asset.generator
  const payloads = doc.bufferViews.map((v, i) => {
    const data = view(i)
    delete v.byteOffset
    return data
  })
  delete doc.buffers[0].byteLength
  return { doc, payloads }
}

// Compare every byte of images, indices, joints and sparse data. Only dense,
// packed float attributes may differ within the stated absolute tolerances.
export function compareGLB(bytes, reference, expected) {
  assert.equal(hash(reference), expected, 'Untrusted reference GLB')
  const a = comparable(bytes), b = comparable(reference)
  const tolerances = new Map()
  for (const mesh of b.doc.meshes) {
    for (const p of mesh.primitives) {
      for (const [name, i] of Object.entries(p.attributes)) {
        const acc = b.doc.accessors[i]
        if (acc.componentType !== 5126 || acc.sparse || acc.byteOffset || b.doc.bufferViews[acc.bufferView].byteStride) continue
        const eps = { POSITION: 1e-7, NORMAL: 1e-6, TANGENT: 1e-6, TEXCOORD_0: 1e-6 }[name]
        if (!eps || b.doc.accessors.filter(x => x.bufferView === acc.bufferView).length !== 1) continue
        const width = { VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type]
        if (width * acc.count * 4 === b.payloads[acc.bufferView].length) tolerances.set(acc.bufferView, { name, eps })
      }
    }
  }
  for (const section of new Set([...Object.keys(a.doc), ...Object.keys(b.doc)])) {
    if (JSON.stringify(a.doc[section]) !== JSON.stringify(b.doc[section])) {
      assert.deepEqual(a.doc[section], b.doc[section], 'Changed GLB ' + section)
    }
  }
  const delta = {}
  for (const [i, data] of a.payloads.entries()) {
    const other = b.payloads[i]
    if (data.equals(other)) continue
    const rule = tolerances.get(i)
    assert.ok(rule, 'Changed GLB bufferView ' + i)
    let max = 0
    for (let j = 0; j < data.length; j += 4) max = Math.max(max, Math.abs(data.readFloatLE(j) - other.readFloatLE(j)))
    assert.ok(max <= rule.eps, 'Changed ' + rule.name + ' by ' + max)
    delta[rule.name] = Math.max(delta[rule.name] ?? 0, max)
  }
  return delta
}

export function verifyApproval(bytes, expected, name) {
  const sha = hash(bytes)
  if (sha === expected) return
  const root = process.env.CHESSMEN_QA_REFERENCE
  assert.ok(root && !existsSync(new URL('../../.git', import.meta.url)), name + ' differs from approval')
  const reference = readFileSync(resolve(root, name))
  const delta = compareGLB(bytes, reference, expected)
  console.log('Equivalent QA GLB', { name, sha, expected, delta })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , file, expected, name] = process.argv
  verifyApproval(readFileSync(file), expected, name)
}
