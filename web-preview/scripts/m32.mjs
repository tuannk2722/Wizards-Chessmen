import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { hash, unpack } from './glb.mjs'
import { slideTiming, soundtrack } from './m2-sound.mjs'
import lock from '../../assets/animations/m2.json' with { type:'json' }
import contact from '../../assets/animations/m32.json' with { type:'json' }
import near from '../../assets/animations/m32-near.json' with { type:'json' }
import headings from '../../assets/animations/m32-yaw.json' with { type:'json' }
import views from '../../assets/animations/m32-views.json' with { type:'json' }

// The return export contains the complete attack, without Probe55. Verify the
// original 195 channels before using it as a single 155-frame clip.
export async function combatAssets(knight) {
  const base=new URL('../../artifacts/m2/'+lock.take+'/',import.meta.url)
  async function read(name,expected=lock.sha256[name]){
    const bytes=await readFile(new URL(name,base))
    assert.equal(hash(bytes),expected,name)
    return bytes
  }
  const manifest=JSON.parse(await read('demo/manifest.json'))
  assert.equal(manifest.knight,knight)
  const source=unpack(await read('../../6e/m2/motion.glb',manifest.queen))
  const motion=await read('recovery/motion.glb')
  const full=unpack(motion)
  function channels({doc,view},frames){
    const [clip]=doc.animations
    const map=new Map()
    for(const {target,sampler} of clip.channels){
      const name=doc.nodes[target.node].name
      if(name==='Probe55')continue
      const {input,output}=clip.samplers[sampler]
      assert.equal(doc.accessors[input].count,frames)
      for(const [tag,i] of [['time',input],['value',output]]){
        const bytes=view(doc.accessors[i].bufferView)
        map.set([name,target.path,tag].join('.'),hash(bytes.subarray(0,bytes.length/frames*115)))
      }
    }
    assert.equal(map.size,390)
    return map
  }
  assert.deepEqual(channels(full,155),channels(source,115))
  // Carry over the approved tangent basis, including the body seam.
  for(const mesh of full.doc.meshes){
    const tangent=({doc,view})=>{
      const i=doc.meshes.find(m=>m.name===mesh.name).primitives[0].attributes.TANGENT
      return view(doc.accessors[i].bufferView)
    }
    tangent(full).set(tangent(source))
  }
  const {cells,source:origin}=JSON.parse(await read('16.json'))
  assert.equal(origin,knight)
  assert.equal(cells.length,16)
  const shards=await read('16.bin')
  const {delay,slides}=slideTiming(contact.attackReach)
  slides[0].mm=3*Math.hypot(70,70)-contact.attackReach
  const {pcm,info}=await soundtrack(contact.impactFrame+delay,230+delay,slides)
  const files={'attack.glb':motion,'shards.bin':shards,'sound.f32':pcm}
  // Near attacks seek into the same PCM after the first slide has ended.
  const quiet=pcm.subarray((info.impactStart-24000)*8,info.impactStart*8)
  assert.ok(quiet.every(byte=>byte===0),'Approach overlaps the impact cue')
  const options={}
  for(const [kind,base] of Object.entries({far:contact,...near})){
    options[kind]=[base,...headings[kind]].map(variant=>{
      const visibility=views[kind][variant.knightYaw]
      assert.equal(visibility.probes.length,5)
      assert.ok(variant.impactFrame>93 && variant.impactFrame<95)
      for(const sign of [-1,1])for(const high of [false,true])
        assert.ok(visibility.views.some(([a,e])=>Math.sign(a)===sign && (e>=50)===high))
      return {...base,...variant,visibility}
    })
  }
  const metadata={contact,near,options,delay,slides,cells,audio:info,source:manifest.queen,return:manifest.recovery.hash,
    files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,{bytes:v.length,sha256:hash(v)}]))}
  const data=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,v.toString('base64')]))
  return {metadata,script:'window.combat='+JSON.stringify({metadata,data})+';'}
}
