import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { checkManifest, checkModel, hash } from './contract.mjs'

const output = '../validation/latest'
await mkdir(output, { recursive: true })
const catalog = []
const reports = {}
const drafts = await readdir('.draft', { withFileTypes: true }).catch(error => {
  if (error.code !== 'ENOENT') throw error
  return []
})
for (const folder of drafts.filter(entry => entry.isDirectory())) {
  const id = folder.name
  const source = '.draft/' + id
  const manifest = JSON.parse(await readFile(source + '/manifest.json'))
  checkManifest(manifest, await readFile('../assets/characters/' + id + '/character.json'), id)
  for (const [prop, digest] of Object.entries(manifest.props)) {
    if (hash(await readFile('../assets/props/' + prop + '/prop.json')) !== digest) {
      throw new Error('Rebuild after editing prop ' + prop)
    }
  }
  for (const pose of manifest.poses) {
    const bytes = await readFile(source + '/' + pose.model)
    reports[id + '/' + pose.id] = await checkModel(bytes, pose)
    const path = 'public/preview/' + id
    await mkdir(path, { recursive: true })
    await writeFile(path + '/' + pose.model, bytes)
    console.log(id, pose.id, pose.triangles, pose.sha256)
  }
  catalog.push(manifest)
}
if (!catalog.length) throw new Error('Dựng model bằng blender/tools/build.py trước khi mở trình xem.')
await writeFile(output + '/validator.json', JSON.stringify(reports, null, 2))
await writeFile('public/preview/catalog.json', JSON.stringify(catalog))
