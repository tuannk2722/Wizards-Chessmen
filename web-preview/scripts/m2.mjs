import { homedir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { slideTiming, soundtrack } from './m2-sound.mjs'
import { hash, unpack } from './glb.mjs'
import { checkQueenAttack } from './queen-m2.mjs'
import { m2WorkDir } from './m2-lock.mjs'

const root = new URL('../../', import.meta.url)
const [take, mode = 'contact'] = process.argv.slice(2)
assert.match(mode, /^(contact|16|24|demo)$/)
const dir = m2WorkDir(take)
const out = new URL(mode+'/', dir)
const read = path => readFile(new URL(path, root))
const queen = await read('artifacts/6e/m2/motion.glb')
await checkQueenAttack(queen)
const knight = await read('artifacts/knight-runtime/r6/48/knight.glb')
const lock = JSON.parse(await read('assets/characters/knight/runtime.json'))
assert.equal(hash(knight), lock.sha256['knight.glb'])
assert.equal(lock.status,'approved')
assert.equal(hash(await read('assets/masters/m3b/centered/knight.blend')),lock.source)
assert.equal(hash(await readFile(join(homedir(),'Downloads/horse.glb'))),lock.horse)
const impact = JSON.parse(await readFile(new URL('impact.json',dir)))
const {delay,slides}=slideTiming(impact.attackReach)
impact.clipFrame=impact.impactFrame
impact.impactFrame+=delay
const manifest = {source:lock.source, horse:lock.horse, move:'b8e5', fps:30, queen:hash(queen), knight:hash(knight), impact,delay,slides}
const data = {manifest, queen:queen.toString('base64'), knight:knight.toString('base64')}
const count=mode==='demo'?'16':mode
if(mode==='demo'){
  const bytes=await readFile(new URL('recovery/motion.glb',dir))
  const {doc,view}=unpack(bytes)
  const [anim]=doc.animations
  manifest.recovery={hash:hash(bytes),start:114+delay,landing:154+delay,seated:slides[1].from,arrival:slides[1].to,end:230+delay}
  // Ship just the return keys. The original r12 clip retains ownership through F114.
  data.tracks={}
  for(const {target,sampler} of anim.channels){
    const {input,output}=anim.samplers[sampler]
    assert.equal(doc.accessors[input].count,155)
    const array=view(doc.accessors[output].bufferView)
    const key=doc.nodes[target.node].name+'.'+target.path
    data.tracks[key]=array.subarray(array.length/155*114).toString('base64')
  }
}
if(mode!=='contact'){
  const {source,cells}=JSON.parse(await readFile(new URL(count+'.json',dir)))
  assert.equal(source,manifest.knight)
  assert.equal(cells.length,Number(count))
  const bytes=await readFile(new URL(count+'.bin',dir))
  manifest.shards={cells,hash:hash(bytes)}
  data.shards=bytes.toString('base64')
}
const bundle = await build({root:fileURLToPath(new URL('web-preview/',root)),configFile:false,publicDir:false,
  build:{write:false,lib:{entry:'study/m2.js',formats:['iife'],name:'Demo'}}})
await mkdir(out)
if(manifest.recovery){
  const {pcm,info}=await soundtrack(impact.impactFrame,manifest.recovery.end,slides)
  manifest.audio=info
  data.sound=pcm.toString('base64')
  await writeFile(new URL('audio.f32',out),pcm)
}
await writeFile(new URL('manifest.json',out),JSON.stringify(manifest,null,2))
await writeFile(new URL('demo.js',out),'window.demo='+JSON.stringify(data)+';\n'+bundle[0].output[0].code)
await writeFile(new URL('index.html',out),await read('web-preview/study/m2.html'))
