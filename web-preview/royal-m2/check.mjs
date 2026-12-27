import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const take = process.argv[2]
assert.match(take, /^[a-z][a-z0-9-]{0,30}$/)
const dir = new URL('../../artifacts/royal-m2/' + take + '/', import.meta.url)
const out = new URL('chrome/', dir)
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({viewport:{width:1200,height:780}})
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', msg => {
  if (['error','warning'].includes(msg.type())) console.log(msg.text().slice(0,180))
  if (msg.type() === 'error' || msg.text().includes('PropertyBinding')) errors.push(msg.text())
})
const wait = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
const select = (name, value) => page.selectOption('#'+name, value)
const capture = async name => {
  await wait()
  await page.screenshot({path:fileURLToPath(new URL(name+'.png',out))})
}
const frame = f => page.locator('#frame').evaluate((e,v) => {
  e.value = v
  e.dispatchEvent(new Event('input'))
},f)
const report = { chrome:browser.version(), errors, playback:[] }
try {
  await page.goto(new URL('index.html',dir).href)
  for (const piece of ['queen','king','knight']) {
    if (piece !== 'queen') await select('piece',piece)
    await page.waitForSelector('body[data-ready="'+piece+'"]')
    await select('view','face')
    await select('faction','Ivory')
    await capture(piece)
    if (piece === 'knight') {
      await select('faction','Crimson')
      await capture('knight-red')
      break
    }
    await page.check('#compare')
    for (const view of ['face','0','45','90','180','270','315','below']) {
      await select('view',view)
      await capture(piece+'-'+view)
    }
    await page.uncheck('#compare')
    await select('view','face')
    await page.uncheck('#normal')
    await capture(piece+'-flat')
    await page.check('#normal')
    await select('faction','Crimson')
    await capture(piece+'-red')
    await select('view','315')
    await capture(piece+'-red-full')
    for (const detail of ['front','back']) {
      await select('view',detail)
      await capture(piece+'-'+detail)
      await page.uncheck('#normal')
      await capture(piece+'-'+detail+'-flat')
      await page.check('#normal')
    }
    await page.click('summary')
    for (const layer of await page.locator('#layers input').all()) {
      await layer.uncheck()
      await wait()
      await layer.check()
    }
    await page.click('summary')
    for (const name of await page.locator('#clip option').evaluateAll(xs=>xs.map(e=>e.value))) {
      await select('clip',name)
      const end = Number(await page.locator('#frame').getAttribute('max'))
      for (const f of [0,end/2,end]) { await frame(f); await wait() }
    }
    await select('faction','Ivory')
    for (const [name, samples] of Object.entries(piece === 'queen'
      ? { SeatedCheek:[48,82,105,120], Grip:[0,13,19], LiftLeft:[60], ReleaseLeft:[0,32], Walk:[46] }
      : { Idle:[0,45,90], TurnLeft:[18,45,74], TurnRight:[18,45,74], Posture:[0,18,46,98,178,196],
          Handle:[0,35,60,104,120], Walk:[18,25,46,88] })) {
      await select('clip',name)
      await select('view', name === 'SeatedCheek' ? 'face' : '45')
      for (const f of samples) {
        await frame(f)
        await capture(piece+'-'+name+'-'+f)
      }
    }
    for (const speed of ['1','0.25','-1','-0.25']) {
      await frame(60)
      await select('speed',speed)
      await page.click('#play')
      await page.waitForFunction(s => (Number(document.querySelector('#frame').value)-60)*Math.sign(s)>1,Number(speed))
      await page.click('#play')
      report.playback.push([piece,speed,await page.inputValue('#frame')])
    }
    console.log(piece,'ok')
  }
  await page.setViewportSize({width:390,height:844})
  await page.reload()
  await page.waitForSelector('body[data-ready="queen"]')
  await capture('mobile')
  assert.deepEqual(errors,[])
} finally {
  await writeFile(new URL('checks.json',out),JSON.stringify(report,null,2))
  await browser.close()
}
