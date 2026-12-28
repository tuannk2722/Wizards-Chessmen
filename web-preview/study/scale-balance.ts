import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import approved from '../../assets/scale.json'

// Percent of the approved room templates. The b7 loader already applies 0.87.
const percentages = Object.entries(approved.percent)

type Royal = 'q'|'k'
const id = (name:string) => document.getElementById(name)!
const field = (name:string) => id(name) as HTMLInputElement

export async function royalStudy(read:(name:string,replacement?:string)=>ArrayBuffer) {
  const rise = (window as Window & {rise?:Record<string,string>}).rise
  if (!rise?.StandUp || !rise.SitDown) throw Error('Thiếu clip đứng hoặc ngồi của Hậu')
  async function clip(name:string,frames:number,key?:string) {
    const stream = new Blob([read(key ?? name,rise![name])]).stream().pipeThrough(new DecompressionStream('gzip'))
    const json = await new Response(stream).json()
    // Packed 6C clips omit UUIDs. The mixer needs separate actions on the same rig.
    const result = T.AnimationClip.parse({...json,uuid:T.MathUtils.generateUUID()})
    if (!result.validate() || !result.name.endsWith('_'+name) || Math.abs(result.duration*30-frames)>.001)
      throw Error('Sai clip '+name)
    return result
  }
  const model = (name:string) => new GLTFLoader().parseAsync(read(name+'.glb'),'')
  const [queen,king,up,down,posture] = await Promise.all([
    model('queen'),model('king'),clip('StandUp',92),clip('SitDown',104),clip('Posture',196,'king.json.gz')
  ])
  function actor(type:Royal) {
    const body = clone(type==='q'?queen.scene:king.scene) as T.Group
    const mixer = new T.AnimationMixer(body)
    const actions = (type==='q'?[up,down]:[posture]).map(c=>{
      const action = mixer.clipAction(c).play()
      action.paused = true
      return action
    })
    const group = new T.Group()
    function sample(frame:number) {
      const second = type==='q' && frame>92
      actions.forEach((action,i)=>{
        action.enabled = i===Number(second)
        action.time = (frame-(i?92:0))/30
      })
      mixer.update(0)
    }
    return {group,body,sample}
  }
  const pool = {q:[] as ReturnType<typeof actor>[],k:[] as ReturnType<typeof actor>[]}
  const count = {q:0,k:0}
  function mount(type:Royal,template:T.Group) {
    const instance = pool[type][count[type]++] ??= actor(type)
    const [figure,chair] = template.children as T.Mesh[]
    // Keep the seated origin through the whole take. Both thrones stay at their
    // original world transform in these clips. loadPieces has already placed them.
    instance.body.position.copy(figure.position)
    instance.group.name = template.name
    instance.body.traverse(mesh=>{
      if (mesh instanceof T.SkinnedMesh) {
        mesh.material = figure.material
        mesh.frustumCulled = false
      }
    })
    instance.group.clear().add(instance.body,chair)
    return instance.group
  }
  function sample(frame:number) {
    for (const type of ['q','k'] as const)
      for (let i=0;i<count[type];i++) pool[type][i].sample(frame)
    id('frame').textContent = 'F'+frame.toFixed(1)+' / 196'
  }
  return {mount,sample,reset(){ count.q=count.k=0 }}
}

export function balanceControls(refresh:()=>void,stop:()=>void,create:(t:string,c:string)=>T.Group,
  royals:Awaited<ReturnType<typeof royalStudy>>) {
  const mode = field('mode'), time = field('time')
  const version = id('version') as HTMLSelectElement
  const label = id('split').lastElementChild!
  const heading = id('experiment').querySelector('h2')!.firstChild!
  id('experiment').insertAdjacentHTML('beforeend','<p id="reach"></p>')
  document.querySelector('aside')!.prepend(id('experiment'))
  id('motion').insertAdjacentHTML('beforeend','<button id="stand">Đứng</button>')
  id('motion').insertAdjacentHTML('beforebegin',`
    <div id="royal">
      <select id="actors" aria-label="Quân đứng lên">
        <option value="qk">Hậu và Vua</option><option value="q">Chỉ Hậu</option><option value="k">Chỉ Vua</option>
      </select>
      <span id="heights"></span>
      <label><input id="chairs" type="checkbox" checked> Hiện ngai</label>
    </div>`)
  id('key').lastElementChild!.textContent = 'Đối chứng M3.3C–D r1. Chuẩn E dùng Mã b7, Tượng c4 và Xe d4. Đặt lại để về tỷ lệ đã chốt. Bảng đo và vòng xoay ứng với tư thế nghỉ. Khi đứng lên, cả hai có thể vượt mép ô.'
  const standing = (type:Royal) => {
    const group = royals.mount(type,create(type,'w'))
    royals.sample(92)
    // Update the bones and the skinned meshes' inverse bind transforms before
    // asking for vertex bounds. Otherwise the seated offset is applied twice.
    group.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(group.children[0],true)
    return {height:(box.max.y-box.min.y)*1000,front:box.max.z*1000}
  }
  const queen = standing('q'), king = standing('k')
  function restore() {
    for (const [type,value] of percentages) field('scale-'+type).value=String(value)
    if (version.value==='before') version.value='after'
  }
  id('reset').onclick = () => { restore(); refresh() }
  id('actors').onchange = id('chairs').onchange = refresh
  id('stand').onclick = () => { stop(); time.value='92'; time.dispatchEvent(new Event('input')) }
  const scale = (t:string) => +field('scale-'+t).value
  function report() {
    const fixed = percentages.every(([t,v])=>scale(t)===v)
    const title = fixed ? 'Chuẩn E' : 'Tùy chỉnh'
    heading.textContent = fixed ? 'Tỷ lệ đã chốt ' : 'Tỷ lệ thử '
    version.options[0].text = label.textContent = title
    const mm = (value:number,t:string) => (value*(version.value==='before'?1:scale(t)/100)).toLocaleString('vi-VN',{maximumFractionDigits:2})
    id('heights').textContent = (version.value==='split'?title+' · ':'')+'Cao khi đứng · Hậu '+mm(queen.height,'q')+' · Vua '+mm(king.height,'k')+' mm'
    id('reach').textContent = 'Tầm trước F92 từ tâm ô · Hậu '+mm(queen.front,'q')+' · Vua '+mm(king.front,'k')+' mm. Mép ô ở 35 mm.'
  }
  function layout(knight:boolean,detail:boolean,jumpMs:number) {
    const pair = mode.value==='pair' ? field('a').value+field('b').value : 'qk'
    const active = !knight && !detail && /[qk]/.test(pair)
    if (!active) stop()
    id('actors').hidden = !pair.includes('q') || !pair.includes('k')
    if (id('actors').hidden) field('actors').value='qk'
    id('royal').hidden = id('stand').hidden = id('reach').hidden = !active
    id('motion').hidden = !active && !knight
    id('rest').textContent = active?'Ngồi':'Nghỉ'
    time.max = String(active?196:jumpMs)
    time.step = active?'0.1':'1'
    time.setAttribute('aria-label',active?'Khung ngồi, đứng và ngồi lại':'Thời gian chuyển tiếp (ms)')
  }
  mode.value='line'
  version.value='after'
  field('piece').value=field('a').value='q'
  field('b').value='k'
  restore()
  version.addEventListener('change',report)
  return {report,layout}
}
