// Repeat the Blender sole selection on the actual exported skinned vertices.
export function checkSoles() {
  const { root, info, mixer, animations } = window.lab
  const body = root.getObjectByName('Body')
  const point = body.position.clone()
  const soles = { L: [], R: [] }
  let worst = 0
  function vertex(i) {
    return body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld).multiplyScalar(1000)
  }
  for (let f = 0; f < info.feet.length; f++) {
    mixer.setTime(Math.min(f / 30, animations[0].duration - 1e-6))
    root.updateMatrixWorld(true)
    if (f === 0) {
      for (let i = 0; i < body.geometry.attributes.position.count; i++) {
        const { x, y } = vertex(i)
        if (y < 1 && x !== 0) soles[x > 0 ? 'L' : 'R'].push(i)
      }
    }
    for (const side of ['L', 'R']) {
      let min = Infinity
      for (const i of soles[side]) min = Math.min(min, vertex(i).y)
      const error = Math.abs(min - info.feet[f][side][0])
      if (!(error < 0.005)) throw Error('Sole mismatch ' + side + ' at ' + f + ', mm ' + error)
      worst = Math.max(worst, error)
    }
  }
  return worst
}

// Use the rendered frame immediately, before the WebGL back buffer is cleared.
export function makeSheet() {
  const sheet = document.createElement('canvas')
  sheet.width = 1200
  sheet.height = 480
  const ctx = sheet.getContext('2d')
  const src = lab.renderer.domElement
  const width = Math.min(src.width, src.height)
  let i = 0
  window.capture = () => {
    const x = (i % 5) * 240,
      y = Math.floor(i / 5) * 240
    ctx.drawImage(src, (src.width - width) / 2, (src.height - width) / 2, width, width, x, y, 240, 240)
    ctx.fillStyle = '#f6e3c1'
    ctx.font = '13px system-ui'
    ctx.fillText(document.querySelector('#time').value, x + 6, y + 17)
    i++
  }
  window.png = () => sheet.toDataURL().split(',')[1]
}

export function angles(frame) {
  const $ = (id) => document.getElementById(id)
  lab.draw(frame)
  for (const angle of [0, 45, 90, -90, 180, 270]) {
    $('angle').value = angle
    lab.view()
    capture()
  }
  $('cloth').checked = false
  for (const [zoom, angle] of [
    ['all', 45],
    ['legs', 90],
    ['feet', 45],
    ['feet', 270],
  ]) {
    $('angle').value = angle
    $('zoom').value = zoom
    lab.view()
    capture()
  }
  if (lab.root.getObjectByName('Skirt').visible) throw Error('Layer toggle')
  return png()
}

// Sample live frames at 1× over the full path, and at 0.25× around the handover.
export async function playback({ max, dir, speed, center = max / 2, slowSpan = 14 }) {
  const play = document.querySelector('#play')
  const span = speed === '1' ? max : slowSpan
  const start = center - (dir * span) / 2
  lab.draw(start)
  const render = lab.renderer.render
  const frames = [],
    gaps = []
  let time = performance.now()
  const begin = time
  lab.renderer.render = function (...args) {
    render.apply(this, args)
    const now = performance.now()
    gaps.push(now - time)
    time = now
    const frame = +document.querySelector('#time').value
    if (frames.length < 10 && (frame - start) * dir >= (frames.length * span) / 10) {
      capture()
      frames.push(frame)
    }
  }
  play.click()
  while (play.textContent === 'Dừng') {
    await new Promise(requestAnimationFrame)
    if (performance.now() - begin > 16000) throw Error('Playback timeout')
    if (speed !== '1' && (+document.querySelector('#time').value - start) * dir >= span) play.click()
  }
  lab.renderer.render = render
  gaps.sort((a, b) => a - b)
  return {
    image: png(),
    frames,
    end: +document.querySelector('#time').value,
    durationMs: time - begin,
    renders: gaps.length,
    p95: gaps[Math.floor(gaps.length * 0.95)],
  }
}
