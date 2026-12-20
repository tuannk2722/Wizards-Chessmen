import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
import { pathToFileURL } from 'node:url'

export const dir = '../validation/latest/queen-runtime/'
const ref = {
  'Master-seat.glb': 'queen-posture/motion.glb',
  'Master-arm.glb': 'queen-motion/standing.glb',
  'Master-motion.glb': 'queen-motion/motion.glb',
}
export async function serve(port) {
  const result = await build({
    configFile: false,
    publicDir: false,
    build: { write: false, lib: { entry: 'study/runtime.js', formats: ['es'] } },
  })
  await writeFile(dir + 'runtime.js', result[0].output[0].code)
  await writeFile(dir + 'index.html', await readFile('study/runtime.html'))
  await writeFile(dir + 'results.html', await readFile('study/results.html'))
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0].slice(1) || 'index.html'
    const type = {
      glb: 'model/gltf-binary',
      html: 'text/html',
      js: 'text/javascript',
      png: 'image/png',
      json: 'application/json',
    }[path.split('.').pop()]
    try {
      if (!/^[\w-]+\.(glb|html|js|png|json)$/.test(path)) throw Error()
      const bytes = await readFile(ref[path] ? '../validation/latest/' + ref[path] : dir + path)
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' })
      res.end(bytes)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((resolve, reject) => server.on('error', reject).listen(port, '127.0.0.1', resolve))
  return server
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await serve(8770)
  console.log('http://127.0.0.1:8770/')
}
