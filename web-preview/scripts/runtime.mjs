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
export async function serve(port, study = 'runtime') {
  const runtime = study === 'runtime'
  const entry = ['lift', 'gait'].includes(study) ? 'player' : study
  const folder = '../validation/latest/queen-' + study + '/'
  const result = await build({
    configFile: false,
    publicDir: false,
    build: { write: false, lib: { entry: 'study/' + entry + '.js', formats: ['es'] } },
  })
  await writeFile(folder + study + '.js', result[0].output[0].code)
  const html = await readFile('study/' + entry + '.html', 'utf8')
  await writeFile(folder + 'index.html', html.replaceAll('{{study}}', study))
  if (runtime) await writeFile(dir + 'results.html', await readFile('study/results.html'))
  return serveFiles(port, folder, runtime ? ref : {})
}

export async function serveFiles(port, folder, aliases = {}, memory = null) {
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0].slice(1) || 'index.html'
    const type = {
      glb: 'model/gltf-binary',
      html: 'text/html',
      js: 'text/javascript',
      png: 'image/png',
      json: 'application/json',
      gz: 'application/gzip',
    }[path.split('.').pop()]
    try {
      if (!/^[\w-]+\.(glb|html|js|png|json|json\.gz)$/.test(path)) throw Error()
      const bytes = memory ? memory.get(path) :
        await readFile(aliases[path] ? '../validation/latest/' + aliases[path] : folder + path)
      if (bytes === undefined) throw Error()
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
  const ports = { runtime: 8770, grip: 8771, gait: 8772, lift: 8773 }
  const study = Object.keys(ports).find((key) => process.argv.includes('--' + key)) ?? 'runtime'
  const port = ports[study]
  if (process.argv.includes('--clips')) {
    await serveFiles(8774, '../artifacts/step0/clips/')
    console.log('http://127.0.0.1:8774/')
  } else {
    await serve(port, study)
    console.log('http://127.0.0.1:' + port + '/')
  }
}
