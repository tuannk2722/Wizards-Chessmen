import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { hash } from '../scripts/glb.mjs'

const take = process.argv[2]
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const dir = new URL('../../artifacts/knight-rig/'+take+'/', import.meta.url)
const out = new URL('chrome/',dir)
const {glbSha256} = JSON.parse(await readFile(new URL('validation.json',dir)))
assert.equal(hash(await readFile(new URL('mounted.glb',dir))),glbSha256)
const browser = await chromium.launch(process.env.CHROME_PATH
  ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'})
const errors = []
try {
  const page = await browser.newPage({viewport:{width:1020,height:896}})
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  page.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url())})
  await page.goto(new URL('index.html',dir).href,{timeout:90000})
  await page.waitForSelector('body[data-ready="knight"]',{timeout:60000})
  assert.equal(await page.locator('#model').evaluate(async el => {
    const bytes = Uint8Array.fromBase64(el.textContent)
    return new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)).toHex()
  }),glbSha256)
  await mkdir(out)
  const canvas = page.locator('canvas')
  const shots = {}
  async function shot(name) {
    const pixels = await canvas.screenshot()
    shots[name] = hash(pixels)
    await writeFile(new URL(name+'.png',out),pixels)
  }
  await writeFile(new URL('desktop.png',out),await page.screenshot({fullPage:true}))
  for (const frame of [1,31,61]) {
    await page.click('[data-frame="'+frame+'"]')
    assert.equal(await page.textContent('#number'),'F'+frame)
    for (const id of '0 45 90 180 270 315 saddle spear handle sole below under rider horse knees cuff profile arch'.split(' ')) {
      await page.selectOption('#view',id)
      await shot(frame+'-'+id)
    }
  }
  await page.selectOption('#view','45')
  await page.check('#bones')
  await shot('bones')
  assert.notEqual(shots.bones,shots['61-45'])
  await page.click('#reset')
  assert.equal(await page.isChecked('#bones'),false)
  assert.equal(await page.locator('#layers input:checked').count(),12)
  assert.equal(new Set([1,31,61].map(n=>shots[n+'-45'])).size,3)
  for(const speed of ['1','0.5']) {
    await page.selectOption('#speed',speed)
    await page.click('#play')
    await page.waitForFunction(()=>Number(document.getElementById('pose').value)>6)
    await page.waitForTimeout(3200/Number(speed))
    await page.click('#play')
    const paused = await page.inputValue('#pose')
    await page.waitForTimeout(250)
    assert.equal(await page.inputValue('#pose'),paused)
    await page.click('#reset')
  }
  for(const frame of [16,46,76,91]) {
    await page.locator('#pose').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},frame)
    assert.equal(await page.textContent('#number'),'F'+frame)
    await shot(frame+'-45')
  }
  await page.setViewportSize({width:390,height:844})
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await writeFile(new URL('mobile.png',out),await page.screenshot({fullPage:true}))
  assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',out),JSON.stringify({chrome:browser.version(),glbSha256,shots,errors},null,2))
  console.log('Passed',Object.keys(shots).length,'captures')
} finally {
  await browser.close()
}
