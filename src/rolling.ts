import lambPicture from './art/lamb-side.webp'

/** The snowball starts small and opens once it is as big as the lamb. Both in the units of a 1200 wide screen. */
const START = 13
const GOAL = 82
/** How far the lamb has to roll it over fresh snow. */
const JOURNEY = 5200
const LAMB = 190
const SPEED = 300
/** Seconds until falling snow has covered a track. */
const COVERED = 9

type Point = { x: number; y: number }
type Dimple = { x: number; y: number; z: number; size: number }
type Puff = Point & { vx: number; vy: number; age: number; life: number; size: number }

const between = (from: number, to: number) => from + Math.random() * (to - from)
const clamp = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value))
const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

function softDot(color: string) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const pen = sprite.getContext('2d')!
  const glow = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, `rgba(${color},1)`)
  glow.addColorStop(0.45, `rgba(${color},.75)`)
  glow.addColorStop(1, `rgba(${color},0)`)
  pen.fillStyle = glow
  pen.fillRect(0, 0, 64, 64)
  return sprite
}

/** Dents spread evenly over the ball, so that it can be seen to roll. */
const dents = (): Dimple[] => Array.from({ length: 22 }, (_, index) => {
  const y = 1 - (2 * (index + 0.5)) / 22
  const ring = Math.sqrt(1 - y * y)
  const turn = index * 2.39996
  return { x: Math.cos(turn) * ring, y, z: Math.sin(turn) * ring, size: between(0.2, 0.52) }
})

export type Rolling = { again: () => void; stop: () => void }

/** A lamb pushing a snowball around a field. It follows the pointer or the arrow keys. */
export function startRolling(canvas: HTMLCanvasElement, onGrow: (part: number) => void, onOpen: () => void): Rolling {
  const pen = canvas.getContext('2d')!
  const picture = new Image()
  picture.src = lambPicture
  const white = softDot('255,255,255')
  const track = softDot('104,128,222')

  let width = 0
  let height = 0
  let unit = 1
  let lamb: Point = { x: 0, y: 0 }
  let ball: Point = { x: 0, y: 0 }
  let heading = 0
  let flipped = false
  let walked = 0
  let pace = 0
  let grown = 0
  let open = false
  let hop = 0
  let target: Point | null = null
  const held = new Set<string>()
  let dimples = dents()
  let tracks: (Point & { size: number; age: number })[] = []
  let puffs: Puff[] = []
  let frame = 0
  let last = performance.now()

  const radius = () => (START + (GOAL - START) * grown) * unit
  const top = () => height * 0.56
  const bottom = () => height - 26 * unit
  /** Things further up the field are further away. */
  const depth = (y: number) => 0.8 + 0.25 * clamp((y - top()) / Math.max(1, bottom() - top()), 0, 1)

  const placeBall = () => {
    const size = radius()
    const far = depth(lamb.y)
    ball = {
      x: clamp(lamb.x + Math.cos(heading) * (LAMB * 0.44 * unit + size * 0.85) * far, size, width - size),
      y: clamp(lamb.y + Math.sin(heading) * (LAMB * 0.16 * unit + size * 0.7) * far, top(), bottom()),
    }
  }

  const begin = () => {
    lamb = { x: width * 0.36, y: height * 0.78 }
    heading = 0
    flipped = false
    grown = 0
    open = false
    target = null
    tracks = []
    dimples = dents()
    placeBall()
  }

  const fit = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    const before = { width, height }
    width = canvas.clientWidth
    height = canvas.clientHeight
    unit = clamp(width / 1200, 0.62, 1.25)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    if (!before.width) begin()
    else {
      lamb = { x: (lamb.x / before.width) * width, y: (lamb.y / before.height) * height }
      tracks = []
      placeBall()
    }
  }

  const burst = () => {
    const size = radius()
    for (let i = 0; i < 90; i++) {
      const angle = between(0, Math.PI * 2)
      const speed = between(40, 420) * unit
      puffs.push({ x: ball.x + Math.cos(angle) * size * 0.5, y: ball.y - size + Math.sin(angle) * size * 0.5, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 160 * unit, age: 0, life: between(0.7, 1.7), size: between(8, 34) * unit })
    }
  }

  const walk = (step: number) => {
    let toX = 0
    let toY = 0
    for (const key of held) { toX += arrows[key][0]; toY += arrows[key][1] }
    let wish = toX || toY ? 1 : 0
    if (!wish && target) {
      toX = target.x - lamb.x
      toY = target.y - lamb.y
      const away = Math.hypot(toX, toY)
      const reach = Math.hypot(ball.x - lamb.x, ball.y - lamb.y)
      wish = away < reach ? 0 : clamp((away - reach) / (50 * unit), 0, 1)
    }
    pace += (wish - pace) * Math.min(1, step * 7)
    if (wish) {
      const turn = Math.atan2(Math.sin(Math.atan2(toY, toX) - heading), Math.cos(Math.atan2(toY, toX) - heading))
      heading += clamp(turn, -5.5 * step, 5.5 * step)
    }
    if (pace < 0.02) return
    const far = depth(lamb.y)
    const stride = SPEED * unit * pace * step * far
    lamb.x = clamp(lamb.x + Math.cos(heading) * stride, LAMB * 0.3 * unit, width - LAMB * 0.3 * unit)
    lamb.y = clamp(lamb.y + Math.sin(heading) * stride * 0.75, top(), bottom())
    walked += stride
    if (Math.cos(heading) < -0.2) flipped = true
    if (Math.cos(heading) > 0.2) flipped = false
    if (open) return

    const before = ball
    placeBall()
    const movedX = ball.x - before.x
    const movedY = ball.y - before.y
    const moved = Math.hypot(movedX, movedY)
    if (moved < 0.01) return
    const size = radius()

    // rolling sideways spins the ball in the picture, rolling nearer tips it forward
    const spin = movedX / size
    const tip = movedY / size
    for (const dimple of dimples) {
      const { x, y, z } = dimple
      dimple.x = x * Math.cos(spin) - y * Math.sin(spin)
      const down = x * Math.sin(spin) + y * Math.cos(spin)
      dimple.y = down * Math.cos(tip) + z * Math.sin(tip)
      dimple.z = z * Math.cos(tip) - down * Math.sin(tip)
    }

    // snow that was already picked up hardly adds anything
    const bare = tracks.some((mark) => mark.age > 0.8 && mark.age < COVERED * 0.6 && Math.abs(mark.x - ball.x) < mark.size * 0.5 && Math.abs(mark.y - ball.y) < mark.size * 0.25)
    grown = Math.min(1, grown + (Math.min(moved, 40) / (JOURNEY * unit)) * (bare ? 0.25 : 1))
    const mark = tracks[tracks.length - 1]
    if (!mark || Math.hypot(mark.x - ball.x, mark.y - ball.y) > size * 0.3 + 3) {
      tracks.push({ x: ball.x, y: ball.y, size: size * 1.7, age: 0 })
      if (Math.random() < 0.6) puffs.push({ x: ball.x, y: ball.y, vx: between(-40, 40), vy: between(-70, -20), age: 0, life: between(0.4, 0.8), size: between(4, 10) * unit })
    }
    onGrow(grown)
    if (grown >= 1) {
      open = true
      hop = 1.6
      target = null
      burst()
      onOpen()
    }
  }

  const drawLamb = () => {
    if (!picture.complete || !picture.naturalWidth) return
    const wide = (LAMB / 0.72) * unit * depth(lamb.y)
    const tall = wide * (picture.naturalHeight / picture.naturalWidth)
    const beat = walked / (26 * unit)
    const jump = hop > 0 ? Math.abs(Math.sin(hop * Math.PI * 2.5)) * 46 * unit : Math.abs(Math.sin(beat)) * 7 * unit * pace
    pen.globalAlpha = 0.5
    pen.drawImage(track, lamb.x - wide * 0.36, lamb.y - wide * 0.06, wide * 0.72, wide * 0.12)
    pen.globalAlpha = 1
    pen.save()
    pen.translate(lamb.x, lamb.y - jump)
    if (flipped) pen.scale(-1, 1)
    pen.rotate((open ? 0 : 0.05 * pace) + Math.sin(beat) * 0.035 * pace)
    pen.drawImage(picture, -wide / 2, -tall + wide * 0.126, wide, tall)
    pen.restore()
  }

  const drawBall = () => {
    if (open) return
    const size = radius()
    const x = ball.x
    const y = ball.y - size
    pen.globalAlpha = 0.75
    pen.drawImage(track, x - size * 1.35, ball.y - size * 0.32, size * 2.7, size * 0.64)
    pen.globalAlpha = 0.55
    pen.drawImage(white, x - size * 1.45, y - size * 1.45, size * 2.9, size * 2.9)
    pen.globalAlpha = 1
    const shade = pen.createRadialGradient(x - size * 0.35, y - size * 0.45, size * 0.1, x, y, size)
    shade.addColorStop(0, '#ffffff')
    shade.addColorStop(0.6, '#f8faff')
    shade.addColorStop(0.9, '#dbe3ff')
    shade.addColorStop(1, '#c6d2ff')
    pen.fillStyle = shade
    pen.beginPath()
    pen.arc(x, y, size, 0, Math.PI * 2)
    pen.fill()
    pen.save()
    pen.clip()
    for (const dimple of dimples) {
      if (dimple.z < 0.05) continue
      const wide = dimple.size * size * 2.2
      pen.globalAlpha = 0.15 * dimple.z
      pen.drawImage(track, x + dimple.x * size - wide / 2, y + dimple.y * size - wide / 2, wide, wide)
      pen.globalAlpha = 0.8 * dimple.z
      pen.drawImage(white, x + dimple.x * size - wide * 0.62, y + dimple.y * size - wide * 0.68, wide * 0.8, wide * 0.8)
    }
    pen.restore()
    pen.globalAlpha = 1
  }

  const draw = (now: number) => {
    const step = Math.min(0.05, (now - last) / 1000)
    last = now
    hop = Math.max(0, hop - step)
    walk(step)
    tracks = tracks.filter((mark) => (mark.age += step) < COVERED)
    puffs = puffs.filter((puff) => (puff.age += step) < puff.life)

    pen.clearRect(0, 0, width, height)
    for (const mark of tracks) {
      pen.globalAlpha = 0.34 * (1 - mark.age / COVERED)
      pen.drawImage(track, mark.x - mark.size / 2, mark.y - mark.size * 0.2, mark.size, mark.size * 0.4)
    }
    pen.globalAlpha = 1
    if (ball.y < lamb.y) { drawBall(); drawLamb() } else { drawLamb(); drawBall() }
    for (const puff of puffs) {
      puff.vy += 420 * unit * step
      puff.x += puff.vx * step
      puff.y += puff.vy * step
      pen.globalAlpha = 1 - puff.age / puff.life
      pen.drawImage(white, puff.x - puff.size / 2, puff.y - puff.size / 2, puff.size, puff.size)
    }
    pen.globalAlpha = 1
    frame = requestAnimationFrame(draw)
  }

  const follow = (event: PointerEvent) => {
    const field = canvas.getBoundingClientRect()
    target = { x: event.clientX - field.left, y: clamp(event.clientY - field.top, top(), bottom()) }
  }
  const press = (event: PointerEvent) => { canvas.setPointerCapture(event.pointerId); follow(event) }
  const rest = (event: PointerEvent) => { if (event.pointerType !== 'mouse' || event.type === 'pointerleave') target = null }
  const keyDown = (event: KeyboardEvent) => {
    if (!(event.key in arrows)) return
    event.preventDefault()
    target = null
    held.add(event.key)
  }
  const keyUp = (event: KeyboardEvent) => held.delete(event.key)
  const letGo = () => held.clear()

  canvas.addEventListener('pointerdown', press)
  canvas.addEventListener('pointermove', follow)
  canvas.addEventListener('pointerup', rest)
  canvas.addEventListener('pointercancel', rest)
  canvas.addEventListener('pointerleave', rest)
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', letGo)
  const resizing = new ResizeObserver(fit)
  resizing.observe(canvas)
  frame = requestAnimationFrame(draw)

  return {
    again: () => { begin(); onGrow(0) },
    stop: () => {
      cancelAnimationFrame(frame)
      resizing.disconnect()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', letGo)
      canvas.removeEventListener('pointerdown', press)
      canvas.removeEventListener('pointermove', follow)
      canvas.removeEventListener('pointerup', rest)
      canvas.removeEventListener('pointercancel', rest)
      canvas.removeEventListener('pointerleave', rest)
    },
  }
}
