export async function benchmark({ rounds, frames }) {
  const { renderer, draw, last, loadInfo, readyMs, fx } = window.lab
  const gl = renderer.getContext()
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const gpuName = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null
  const memory = () => ({ ...renderer.info.memory, heap: performance.memory?.usedJSHeapSize ?? null })
  const wait = () => new Promise((r) => requestAnimationFrame(r))
  const stats = (a) => {
    if (!a.length) return null
    const ordered = [...a].sort((x, y) => x - y)
    const pct = (p) => ordered[Math.ceil(p * a.length) - 1]
    return { n: a.length, p50: pct(0.5), p95: pct(0.95), max: pct(1) }
  }
  for (let i = 0; i < 35; i++) {
    await wait()
    draw(i * 3)
  }
  const samples = [],
    submit = [],
    gpu = [],
    resources = [memory()],
    queries = []
  let calls = 0,
    triangles = 0
  let prev = await wait()
  for (let i = 0; i < rounds * frames; i++) {
    const query = ext && i % 5 === 0 ? gl.createQuery() : null
    if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
    const start = performance.now()
    draw((last * (i % frames)) / (frames - 1))
    submit.push(performance.now() - start)
    if (query) {
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      queries.push(query)
    }
    calls = Math.max(calls, renderer.info.render.calls)
    triangles = Math.max(triangles, renderer.info.render.triangles)
    const now = await wait()
    samples.push(now - prev)
    prev = now
    if ((i + 1) % frames === 0) resources.push(memory())
  }
  const disjoint = ext && gl.getParameter(ext.GPU_DISJOINT_EXT)
  for (const q of queries) {
    if (!disjoint && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))
      gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
    gl.deleteQuery(q)
  }
  return {
    gpuName,
    loadInfo,
    readyMs,
    fx,
    resources,
    calls,
    triangles,
    resolution: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    frame: stats(samples),
    cpuSubmit: stats(submit),
    gpu: stats(gpu),
    over50: samples.filter((t) => t > 50).length,
    fps: (1000 * samples.length) / samples.reduce((a, b) => a + b),
    samples,
  }
}
