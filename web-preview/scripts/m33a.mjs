import assert from 'node:assert/strict'
import { mkdir,readFile,writeFile,copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import validator from 'gltf-validator'
import { hash,unpack } from './glb.mjs'
import { source,lock } from './m31-lock.mjs'
import { workDir } from './m33a-lock.mjs'
import { takes } from './pawn-motion.mjs'

const [take,run]=process.argv.slice(2)
assert.match(run,/^[a-z][a-z0-9-]{0,30}$/)
const web=new URL('../',import.meta.url)
const base=workDir(take)
const out=new URL(run+'/',base)
const data={}, files={}
async function add(name,path,expected) {
  const bytes=await readFile(path)
  const sha256=hash(bytes)
  if(expected)assert.equal(sha256,expected,name)
  data[name]=bytes.toString('base64')
  files[name]={sha256,bytes:bytes.length}
  return bytes
}
const model=JSON.parse(await readFile(new URL('model.json',base)))
const meshes=[]
for(const name of ['pawn','chips','gauge']){
  const path=new URL((name==='pawn'?'':'fracture/')+name+'.glb',base)
  const bytes=await add(name,path,name==='pawn'?model.sha256:null)
  const {issues}=await validator.validateBytes(bytes)
  assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,5)))
  const {doc}=unpack(bytes)
  if(name==='pawn'){
    assert.deepEqual(doc.materials.map(m=>m.name),['Ivory','Crimson'])
    assert.equal(doc.images.length,3)
    assert.equal(doc.accessors[doc.meshes[0].primitives[0].indices].count,3*model.level)
  }else assert.ok(doc.materials.some(m=>m.name==='Fresh'))
  meshes.push(bytes)
}
const motion=await takes(...meshes)
const json=JSON.stringify(motion)
for(const [name,sha] of Object.entries(source.inputs)){
  const board=name==='board.glb'
  const path=board?lock.take+'/board70.glb':source.pieces+'/'+name
  await add(name,new URL('../artifacts/m31/'+path,web),board?lock.sha256['board70.glb']:sha)
}
const [bundle]=await build({
  root:fileURLToPath(web),configFile:false,publicDir:false,
  build:{write:false,target:'es2022',lib:{entry:'pawn/review.ts',formats:['iife'],name:'PawnReview'}}
})
await mkdir(out)
await writeFile(new URL('motion.json',out),json)
await writeFile(new URL('manifest.json',out),JSON.stringify({
  status:'review',take,files,clip:motion.clip,motion:hash(Buffer.from(json))
},null,2))
await writeFile(new URL('data.js',out),'window.study='+JSON.stringify({data,motion})+';')
await writeFile(new URL('review.js',out),bundle.output.find(o=>o.type==='chunk').code)
for (const name of ['index.html', 'review.css']) {
  // Git checks out LF. The approved offline files end with one CRLF.
  const text = await readFile(new URL('pawn/' + name, web), 'utf8')
  await writeFile(new URL(name, out), text.replace(/\r\n/g, '\n').replace(/\n$/, '\r\n'))
}
await copyFile(new URL('node_modules/chess.js/LICENSE',web),new URL('chess.js-LICENSE.txt',out))
console.log(new URL('index.html',out).href)
