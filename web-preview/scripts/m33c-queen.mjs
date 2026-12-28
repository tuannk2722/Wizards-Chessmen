// Bake the actual game pose. Neither the rig bind pose nor the isolated
// character export includes all the offsets used by the seated board piece.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'
import pawn from '../../assets/m33a.json' with {type:'json'}
import { source } from './m31-lock.mjs'
import { loadPieces } from './m31-pieces.ts'
import { hash } from './glb.mjs'

const take=process.argv[2]
assert.match(take ?? '',/^queen-[a-z0-9-]{1,24}$/)
const root=new URL('../../',import.meta.url)
const out=new URL('artifacts/m33c/'+take+'/',root)
// The offline cut only consumes geometry. Texture decoding belongs to Chrome.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const pieces=await loadPieces(async name=>{
  const p=name==='pawn.glb'
  const path=p ? 'm33a/'+pawn.take : 'm31/'+source.pieces
  const raw=await readFile(new URL('artifacts/'+path+'/'+name,root))
  assert.equal(hash(raw),p ? pawn.sha256[name] : source.inputs[name],name)
  return new Uint8Array(raw).buffer
})
const queen=pieces.create('q','w')
queen.updateMatrixWorld()
const rest=queen.children.map((mesh,i)=>{
  const g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
  assert.equal(g.index.count/3,[47522,6900][i])
  const attrs=Object.fromEntries(['position','normal','uv','tangent'].map(k=>[k,Array.from(g.attributes[k].array)]))
  return {...attrs,indices:Array.from(g.index.array)}
})
await mkdir(new URL('../',out),{recursive:true})
await mkdir(out)
await writeFile(new URL('rest.json',out),JSON.stringify(rest),{flag:'wx'})
execFileSync('blender',['-b','-t','3','--factory-startup','--disable-autoexec','--python-exit-code','1',
  '-P',fileURLToPath(new URL('blender/tools/m33c_queen.py',root)),'--',take],{stdio:'inherit'})
const bytes=await readFile(new URL('queen.glb',out))
const {issues}=await validator.validateBytes(bytes)
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,4)))
const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')
assert.equal(scene.children.length,20)
// Recheck the *decoded* floats. UV seams and the cut material split vertices
// on purpose. After welding by local position, each edge must have two faces.
function checkEdges(node){
  const ids=new Map(),edges=new Set()
  for(const {geometry,position} of node.children){
    assert.equal(position.length(),0)
    const {position:p,normal,uv}=geometry.attributes
    assert.ok(p.count===normal.count && p.count===uv.count)
    const local=Array.from({length:p.count},(_,i)=>{
      const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',')
      if(!ids.has(key))ids.set(key,ids.size)
      return ids.get(key)
    })
    const index=geometry.index.array
    // Pack a pair of 16-bit vertex IDs into one directed edge key.
    assert.ok(ids.size<65536)
    for(let i=0;i<index.length;i++){
      const a=local[index[i]],b=local[index[i%3===2?i-2:i+1]]
      const edge=a*65536+b
      assert.ok(a!==b && !edges.has(edge),node.name)
      edges.add(edge)
    }
  }
  for(const edge of edges)assert.ok(edges.has((edge%65536)*65536+Math.floor(edge/65536)),node.name)
}
const surfaces=[new Map(),new Map()]
for(const [i,node] of scene.children.entries()){
  const name=i<14 ? 'Queen' : 'Throne'
  assert.match(node.name,new RegExp('^'+name+'_[012]_'+String(i).padStart(2,'0')+'$'))
  assert.deepEqual(node.children.map(m=>m.material.name),[name,'Fresh'])
  assert.ok(node.position.length()>0 && node.position.length()<.1)
  checkEdges(node)
  const surface=surfaces[i<14?0:1]
  const offset=node.position.toArray()
  const {uv,...attrs}=node.children[0].geometry.attributes
  for(let j=0;j<uv.count;j++){
    const key=[uv.getX(j),uv.getY(j)].join(',')
    if(!surface.has(key))surface.set(key,[])
    surface.get(key).push({attrs,j,offset})
  }
}
// Every original corner must survive, with the same UV and tangent basis.
for(const [i,m] of rest.entries()){
  let maxError=0
  for(let k=0;k<m.uv.length/2;k++){
    const corners=surfaces[i].get([m.uv[2*k],m.uv[2*k+1]].join(','))
    const error=Math.min(...(corners??[]).map(({attrs,j,offset})=>{
      for(const key of ['normal','tangent']){
        const {array,itemSize:n}=attrs[key]
        for(let d=0;d<n;d++)if(Math.abs(array[n*j+d]-m[key][n*k+d])>1e-6)return Infinity
      }
      return Math.hypot(...offset.map((v,d)=>v+attrs.position.array[3*j+d]-m.position[3*k+d]))*1000
    }))
    maxError=Math.max(maxError,error)
  }
  assert.ok(maxError<.00001,'Sai lệch bề mặt ở F0')
  console.log({mesh:i,corners:m.uv.length/2,maxErrorMm:maxError})
}
console.log({bytes:bytes.length,sha256:hash(bytes)})
