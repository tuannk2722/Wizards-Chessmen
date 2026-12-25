import * as T from 'three'

const axis = new T.Vector3(0, 1, 0)
const forward = yaw => new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
const radians = T.MathUtils.degToRad

// 6C Walk has identical poses at Support_R 46 and 74, 20 mm apart.
// Repeat only that interval. Keep one acceleration and one braking phase.
export function sequence(clips, names, yaw = 0) {
  let at = new T.Vector3(), frame = 0, state, side
  const segments = [], events = []
  for (const request of names) {
    const [name, cells = 1, diagonal = false] = Array.isArray(request) ? request : [request]
    const c = clips[name]
    if (!c || (state && state !== c.entry)) throw Error('Không nối được ' + name)
    if (name.startsWith('Release') && name !== 'Release' + side) throw Error('Sai bên nhả')
    if (name.startsWith('Lift')) side = name.slice(4)
    if (name === 'SitDown' && (at.distanceTo(forward(yaw).multiplyScalar(.023)) > .00001 ||
        Math.abs(Math.sin(yaw / 2)) > .0001)) throw Error('Ngai lệch vị trí hoặc hướng')
    const walk = name === 'Walk'
    if (!Number.isInteger(cells) || cells < 1 || cells > 7) throw Error('Ngoài 1–7 ô')
    const distance = cells * .06 * (diagonal ? Math.SQRT2 : 1)
    const repeats = walk ? Math.round(distance / .02) - 3 : 0
    const [a, b] = c.rootMmDeg
    const start = frame
    frame += c.end - c.start + repeats * 28
    const rotation = yaw - radians(a[3])
    const offset = at.clone().sub(new T.Vector3(a[0], a[2], -a[1]).multiplyScalar(.001).applyAxisAngle(axis, rotation))
    const index = segments.length
    const segment = { name, start, end: frame, repeats, offset, rotation, index,
      origin: -a[1] / 1000, scale: walk ? distance / (.06 + .02 * repeats) : 1 }
    segments.push(segment)
    for (const m of c.markers) {
      const count = m.frame > 46 && m.frame <= 74 ? repeats : 0
      for (let i = 0; i <= count; i++) {
        events.push({ name: m.name, index, frame: start + m.frame + 28 * (m.frame > 74 ? repeats : i) })
      }
    }
    at = walk ? at.clone().addScaledVector(forward(yaw), distance)
      : new T.Vector3(b[0], b[2], -b[1]).multiplyScalar(.001).applyAxisAngle(axis, rotation).add(offset)
    // rotation is the difference between the desired and baked entry headings.
    yaw = rotation + radians(b[3])
    state = c.exit
  }
  events.sort((a, b) => a.frame - b.frame)
  return { segments, events, end: frame, at, yaw, state }
}

export function player(model, clips) {
  const mixer = new T.AnimationMixer(model)
  const root = model.getObjectByName('Root')
  const throne = model.getObjectByName('ThroneRoot')
  let action, plan, frame, attached, run = 0
  const log = []
  const fired = new Set()
  function sample(f, s = plan.segments.find(x => f <= x.end)) {
    const clip = clips[s.name]
    if (!clip) throw Error('Thiếu ' + s.name)
    const local = f - s.start
    const cycles = Math.min(s.repeats, Math.max(0, Math.floor((local - 46) / 28)))
    if (action?.getClip() !== clip) {
      action?.stop()
      action = mixer.clipAction(clip).reset().setLoop(T.LoopOnce, 1).play()
      action.clampWhenFinished = true
    }
    action.paused = false
    mixer.setTime((local - cycles * 28) / 30)
    model.rotation.y = s.rotation
    model.position.copy(s.offset)
    if (s.name === 'Walk') {
      // Mixer may skip writing an unchanged channel. Apply travel to the
      // parent instead of mutating the sampled Root track.
      const dz = (root.position.z - s.origin) * (s.scale - 1) + cycles * .02 * s.scale
      model.position.addScaledVector(forward(s.rotation), dz)
    }
    if (throne && /^(Walk|TurnLeft|TurnRight|Stand|Look)$/.test(s.name)) {
      throne.position.copy(model.position).negate().applyAxisAngle(axis, -s.rotation)
      throne.rotation.set(0, -s.rotation, 0)
    }
    // The baked throne drives both hands. Reparenting it to one wrist would
    // apply motion twice. Derive the constraint state even for reverse seeks.
    attached = s.name === 'Grip' && f === s.end || s.name === 'Hold' ||
      s.name.startsWith('Lift') || (s.name.startsWith('Release') &&
        f < plan.events.find(e => e.index === s.index && e.name === 'Open').frame)
    model.updateMatrixWorld(true)
    return s
  }
  function seek(f) {
    frame = T.MathUtils.clamp(f, 0, plan.end)
    return sample(frame)
  }
  function advance(delta) {
    const next = Math.min(plan.end, frame + delta)
    if (next > frame) {
      for (const e of plan.events) {
        if (e.frame <= frame || e.frame > next) continue
        const key = [e.index, e.frame, e.name].join('/')
        if (fired.has(key)) continue
        fired.add(key)
        const s = sample(e.frame, plan.segments[e.index])
        log.push({ ...e, run, clip: s.name, attached, position: root.getWorldPosition(new T.Vector3()).toArray() })
      }
    }
    return seek(next)
  }
  function start(next) {
    plan = next
    run++
    fired.clear()
    log.length = 0
    frame = -1
    advance(1)
  }
  return { start, sample, seek, advance, log, root, throne, model,
    get plan() { return plan }, get frame() { return frame }, get attached() { return attached },
    replace(next, at = frame) { plan = next; seek(at) } }
}
