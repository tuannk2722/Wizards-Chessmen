// Wall-clock smoke test independent of the stepped capture and replay harness.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {m2WorkDir} from '../scripts/m2-lock.mjs'

const take=process.argv[2]
const dir=new URL('demo/',m2WorkDir(take))
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[],results=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('index.html',dir).href)
  await page.waitForFunction(()=>window.m2)
  const state=()=>page.evaluate(()=>m2.state())
  const click=id=>page.locator('#'+id).click()
  await page.screenshot({path:fileURLToPath(new URL('preview.jpg',dir))})
  await click('play')
  await page.waitForFunction(()=>m2.state().frame>20)
  await click('play')
  const paused=await state()
  assert.ok(!paused.playing && !paused.audio)
  const angle=()=>page.evaluate(()=>m2.camera.position.toArray())
  const before=await angle()
  await page.mouse.move(560,345)
  await page.mouse.down()
  await page.mouse.move(750,395,{steps:5})
  await page.mouse.up()
  assert.notDeepEqual(before,await angle())
  assert.deepEqual(await state(),paused)
  await click('reset')
  for(const speed of ['.5','1','2']){
    await page.selectOption('#speed',speed)
    const start=Date.now()
    await click('play')
    await page.waitForFunction(()=>m2.state().frame===m2.end)
    const s=await state()
    assert.equal(s.impacts,1)
    assert.ok(!s.playing && !s.audio && !s.live && !s.visible)
    results.push({speed,ms:Date.now()-start,...s})
  }
  const frames=await page.evaluate(()=>m2.end*2+1)
  for(const file of ['normal','slow']){
    const url=new URL(file+'.mp4',dir)
    await page.goto(url.href)
    const movie=await page.evaluate(async()=>{
      const video=document.querySelector('video')
      video.muted=true
      video.playbackRate=2
      await video.play()
      return new Promise((resolve,reject)=>{
        video.onerror=()=>reject(Error('Video'))
        video.onended=()=>resolve({duration:video.duration,width:video.videoWidth,height:video.videoHeight,frames:video.getVideoPlaybackQuality().totalVideoFrames})
      })
    })
    assert.ok(movie.frames>=frames-1)
    results.push({file,...movie})
  }
  assert.deepEqual(errors,[])
  await writeFile(new URL('playback.json',dir),JSON.stringify(results,null,2))
  console.log(results)
}finally{await browser.close()}
