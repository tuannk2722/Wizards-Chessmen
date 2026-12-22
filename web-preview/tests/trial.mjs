import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'node:url'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

import { dir, work } from '../scripts/trial-folder.mjs'
const out = new URL('web-'+Date.now()+'/',dir)
await mkdir(out)
console.log(fileURLToPath(out))
const browser = await chromium.launch({channel:'chrome'})
const result = { version:browser.version(),errors:[] }
try {
  for (const name of !work && process.argv.length > 2 ? process.argv.slice(2) : ['B20','A20','BMaster','AMaster']) {
    const level = name.slice(1), task = name[0], walk = task === 'A'
    const page = await browser.newPage({viewport:{width:1000,height:680}})
    page.on('pageerror',e=>result.errors.push(e.message))
    await page.goto(new URL('index.html?qa&task='+task+'&lod='+level,dir).href)
    const ready = () => page.waitForFunction(()=>document.querySelector('#status').textContent === '',null,{timeout:90000})
    await ready()
    if (walk && !work) {
      await page.selectOption('#pair','123')
      await ready()
    }
    const frames = walk ? [0,37,69,90,92,94,138,210,212] : [0,48,65,78.5,90,111.5,120,135,180]
    const data = []
    const ids = work ? (walk ? '1' : '2') : walk ? '123' : '12'
    for (const i of ids) {
      const r = JSON.parse(await readFile(new URL(task+i+(i==='2'?(walk?'/r5/':'/r3/'):'/final/')+level+'/result.json',dir)))
      data.push(r.tracks)
    }
    const peak = await page.evaluate(({frames,data})=>{
      let peak = 0
      for (const f of frames.filter(Number.isInteger)) {
        window.trialQA.draw(f)
        window.trialQA.actors.forEach(({root,action},i)=>{
          if (Math.abs(action.getClip().duration*30-data[i].length+1)>.001) throw Error('duration')
          for (const [bone,[x,y,z]] of Object.entries(data[i][f])) {
            const b = root.getObjectByName(bone)
            const p = b.getWorldPosition(b.position.clone()).multiplyScalar(1000)
            peak = Math.max(peak,Math.hypot(p.x-x,p.y-z,p.z+y))
          }
        })
      }
      return peak
    },{frames,data})
    console.log(name,peak)
    assert.ok(peak < .005)
    result[name] = { peak, playback:[] }
    if (walk) {
      const stance = await page.evaluate(() => window.trialQA.actors.map(({root,mixer,action}) => {
        const body = root.getObjectByName('Body')
        const positions = body.geometry.attributes.position
        const soles = [[],[]]
        for (let i = 0; i < positions.count; i++) {
          if (positions.getY(i) < .001) soles[Number(positions.getX(i)>0)].push(i)
        }
        if (soles.some(ids => !ids.length)) throw Error('Missing sole samples')
        let peak = 0
        for (let step=0; step<7; step++) {
          let base
          for (let tick=16; tick<=40; tick++) {
            action.paused = false
            mixer.setTime((103 + step*14 + tick/4)/30)
            root.updateMatrixWorld(true)
            const samples = soles[step%2].map(i => body.getVertexPosition(i,body.position.clone()).applyMatrix4(body.matrixWorld))
            base ??= samples
            samples.forEach((v,i) => { peak = Math.max(peak,v.distanceTo(base[i])*1000) })
          }
        }
        return peak
      }))
      console.log(name,'stance',stance)
      result[name].stance = stance
      assert.ok(stance[work ? 0 : 1] < .005)
    }
    const shot = label => page.screenshot({path:fileURLToPath(new URL(name+'-'+label+'.png',out))})
    for (const [i,f] of frames.entries()) {
      await page.selectOption('#angle',String([0,-35,90,-90,0,45,180,-35,0][i]))
      await page.evaluate(f=>window.trialQA.draw(f),f)
      await shot(i)
    }
    await page.selectOption('#angle',walk?'90':'-35')
    await page.selectOption('#zoom',walk?'feet':'face')
    await page.evaluate(f=>window.trialQA.draw(f),walk?138:90)
    await shot('a')
    await page.selectOption('#layer',{index:walk?2:1})
    await shot('b')
    if (work) {
      await page.selectOption('#angle','play')
      await page.selectOption('#layer',{index:0})
      await page.selectOption('#zoom','full')
    } else await page.check('#phase')
    await page.evaluate(f=>window.trialQA.draw(f),walk?138:48)
    await shot('c')
    if (!work) await page.uncheck('#phase')
    await page.selectOption('#layer',{index:0})
    await page.selectOption('#zoom','full')
    for (const speed of [1,-1,.25,-.25]) {
      const start = (walk?92:105)-Math.sign(speed)*2
      await page.selectOption('#speed',String(speed))
      await page.evaluate(t=>{window.trialQA.draw(t);document.querySelector('#play').click()},start)
      await page.waitForFunction(({start,speed})=>(+document.querySelector('#time').value-start)*Math.sign(speed)>3,{start,speed})
      await shot('play'+speed)
      result[name].playback.push(await page.evaluate(()=>{
        document.querySelector('#play').click()
        return document.querySelector('#time').value
      }))
    }
    await page.close()
    await writeFile(new URL('result.json',out),JSON.stringify(result))
  }
  assert.deepEqual(result.errors,[])
} finally {
  await browser.close()
}
