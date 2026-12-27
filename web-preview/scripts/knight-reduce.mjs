// Binary stdin/stdout keeps the high mesh local to this build.
import { readFileSync } from 'node:fs'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

const data = readFileSync(0)
const n = data.readUInt32LE()
const xyz = new Float32Array(data.buffer, data.byteOffset + 4, n)
const indices = new Uint32Array(data.buffer, data.byteOffset + 4 + 4 * n, data.length / 4 - n - 1)
await MeshoptSimplifier.ready
const [faces] = MeshoptSimplifier.simplify(indices, xyz, 3, 3 * 60000, 1)
process.stdout.write(Buffer.from(faces.buffer, faces.byteOffset, faces.byteLength))
