import assert from 'node:assert/strict'
import { unpack } from './glb.mjs'

// Copy the two M2 materials and their PNGs onto the frozen r11 geometry.
// The original King rig, chair and posture clip stay in the source archive.
export function dressKing(lap,king){
  const {doc}=unpack(lap)
  const {doc:source,view}=unpack(king)
  assert.equal(doc.images,undefined)
  assert.deepEqual(source.materials.map(m=>m.name),['Ivory','Crimson'])
  const chunks=[lap.subarray(28+lap.readUInt32LE(12))]
  let offset=chunks[0].length
  doc.materials=source.materials
  doc.textures=source.textures
  doc.samplers=source.samplers
  doc.images=source.images.map(image=>{
    const bytes=view(image.bufferView)
    const bufferView=doc.bufferViews.length
    doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})
    const pad=(4-bytes.length%4)%4
    chunks.push(bytes,Buffer.alloc(pad))
    offset+=bytes.length+pad
    return {...image,bufferView}
  })
  doc.buffers[0].byteLength=offset
  const json=Buffer.from(JSON.stringify(doc))
  const padded=Buffer.alloc(Math.ceil(json.length/4)*4,32)
  json.copy(padded)
  const header=Buffer.from(lap.subarray(0,20))
  header.writeUInt32LE(28+padded.length+offset,8)
  header.writeUInt32LE(padded.length,12)
  const bin=Buffer.from(lap.subarray(20+lap.readUInt32LE(12),28+lap.readUInt32LE(12)))
  bin.writeUInt32LE(offset,0)
  return Buffer.concat([header,padded,bin,...chunks])
}
