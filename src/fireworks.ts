import { lambShapes } from './lambShapes'

const palette = ['255,255,255', '205,214,255', '255,170,216', '255,140,200', '190,206,255', '196,184,255']
const WHITE = 0, BLUSH = 1, ROSE = 2, PINK = 3
/** When the sparks leave the letters and the home page starts to show, in seconds. */
const END = 7
/** When the first letter is typed, and the pause between keys. */
const TYPING = 3.55
const KEY = 0.085
/** When the three rockets carrying the letters burst. */
const LETTERS = 3.05

type Spark = { x: number; y: number; vx: number; vy: number; drag: number; age: number; life: number; size: number; color: number }
/** A spark that flies to one point of a drawing, holds it there, then falls. */
type Dot = { fromX: number; fromY: number; x: number; y: number; age: number; fly: number; until: number; size: number; color: number; seed: number }
type Rocket = { x: number; y: number; fromY: number; age: number; time: number; color: number; burst: () => void }

const between = (from: number, to: number) => from + Math.random() * (to - from)
const easeOut = (t: number) => 1 - (1 - t) ** 4

function glowSprite(color: string) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const pen = sprite.getContext('2d')!
  const glow = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, 'rgba(255,255,248,1)')
  glow.addColorStop(0.16, `rgba(${color},.95)`)
  glow.addColorStop(0.42, `rgba(${color},.26)`)
  glow.addColorStop(1, `rgba(${color},0)`)
  pen.fillStyle = glow
  pen.fillRect(0, 0, 64, 64)
  return sprite
}

type Glyph = { char: string; line: number; x: number; y: number; width: number; at: number }

/** Lays the greeting out as tightly spaced typewriter type that fits the screen. */
function setGreeting(pen: CanvasRenderingContext2D, width: number, height: number) {
  const lines = width > height ? ['Happy New Year', '2027'] : ['Happy', 'New Year', '2027']
  const font = (size: number) => `400 ${size}px "Courier Prime", "Courier New", monospace`
  pen.font = font(100)
  const letter = pen.measureText('H').width / 100
  const tight = letter - 0.13
  const space = 0.3
  const measure = (line: string) => [...line].reduce((sum, char) => sum + (char === ' ' ? space : tight), 0)
  const size = Math.min((width * 0.86) / Math.max(...lines.map(measure)), (height * 0.6) / lines.length)
  const leading = size * 0.92
  const top = height / 2 - (leading * lines.length) / 2
  const glyphs: Glyph[] = []
  lines.forEach((text, line) => {
    let x = (width - measure(text) * size) / 2
    for (const char of text) {
      if (char !== ' ') glyphs.push({ char, line, x: x - 0.065 * size, y: top + leading * (line + 0.76), width: letter * size, at: TYPING + (glyphs.length + line * 2) * KEY })
      x += (char === ' ' ? space : tight) * size
    }
  })
  const fill = pen.createLinearGradient(0, top, 0, top + leading * lines.length)
  fill.addColorStop(0.1, '#ffffff')
  fill.addColorStop(0.45, '#ffffff')
  fill.addColorStop(0.7, '#dfe5ff')
  fill.addColorStop(0.95, '#ccd6ff')
  return { glyphs, size, leading, top, height: leading * lines.length, font: font(size), fill }
}

function pointsOf(canvas: HTMLCanvasElement, wanted: number, outline = false) {
  const { width, height } = canvas
  const { data } = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height)
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 150
  const found: [number, number][] = []
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      if (!solid(x, y)) continue
      const edge = !solid(x - 3, y) || !solid(x + 3, y) || !solid(x, y - 3) || !solid(x, y + 3)
      if (!outline || edge) found.push([x, y])
    }
  }
  for (let i = found.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[found[i], found[j]] = [found[j], found[i]]
  }
  return found.slice(0, wanted)
}

function sheepPoints() {
  const canvas = document.createElement('canvas')
  canvas.width = 420
  canvas.height = 340
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  pen.translate(15, 38)
  pen.scale(1.3, 1.3)
  pen.fill(new Path2D(lambShapes.leap.d))
  return [...pointsOf(canvas, 460, true), ...pointsOf(canvas, 260)].map(([x, y]) => [(x - 210) / 420, (y - 170) / 420])
}

type Show = { stop: () => void; launch: (x: number, y: number) => void }

/** Runs the opening show: fireworks, one of them a sheep, whose sparks then gather into the greeting. */
export function startFireworks(sky: HTMLCanvasElement, words: HTMLCanvasElement, onEnd: () => void): Show {
  const width = window.innerWidth
  const height = window.innerHeight
  const scale = Math.min(window.devicePixelRatio || 1, 1.5)
  for (const canvas of [sky, words]) {
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
  }
  const pen = sky.getContext('2d')!
  const sprites = palette.map(glowSprite)
  const unit = Math.min(width, height)
  let sparks: Spark[] = []
  let dots: Dot[] = []
  let rockets: Rocket[] = []
  let flashes: { x: number; y: number; age: number; size: number; color: number }[] = []
  let frame = 0
  let stopped = false

  const flash = (x: number, y: number, size: number, color: number) => flashes.push({ x, y, age: 0, size, color })

  const burst = (x: number, y: number, size: number, color: number) => {
    flash(x, y, size * 2.6, color)
    const second = Math.random() < 0.5 ? WHITE : (color + 1) % palette.length
    const count = Math.round(110 + size * 0.2)
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + between(-0.05, 0.05)
      const inner = i % 3 === 0
      const speed = size * (inner ? between(0.8, 1.5) : i % 3 === 1 ? between(2.9, 3.2) : between(2.2, 2.5))
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, drag: 2.5, age: 0, life: between(1.4, 2.4), size: between(11, 22), color: inner ? second : color })
    }
  }

  const launch = (x: number, y: number, color: number, then?: () => void, time = 0.75) => {
    rockets.push({ x, y, fromY: height + 20, age: 0, time, color, burst: then ?? (() => burst(x, y, unit * between(0.2, 0.28), color)) })
  }

  const cues: { at: number; run: () => void }[] = []
  const cue = (at: number, x: number, y: number, color: number) => cues.push({ at, run: () => launch(width * x, height * y, color) })
  cue(0, 0.5, 0.34, BLUSH)
  cue(0.3, 0.2, 0.26, PINK)
  cue(0.5, 0.82, 0.3, 5)
  cue(2.3, 0.1, 0.2, 4)
  cue(2.5, 0.9, 0.18, ROSE)
  cue(3.3, 0.24, 0.16, 5)
  cue(3.7, 0.78, 0.82, PINK)
  cue(4, 0.14, 0.8, BLUSH)
  cue(4.4, 0.62, 0.15, 4)
  cue(4.8, 0.36, 0.86, ROSE)
  cues.push({ at: END - 0.3, run: () => flash(width / 2, height / 2, unit * 1.3, ROSE) })

  const prepare = async () => {
    const font = document.fonts.load('400 80px "Courier Prime"', 'Happy New Year 2027').catch(() => [])
    await Promise.race([font, new Promise((done) => setTimeout(done, 1500))])
    const sheep = sheepPoints()
    if (stopped) return

    cues.push({
      at: 0.85,
      run: () => {
        const x = width * 0.5
        const y = height * 0.44
        launch(x, y, WHITE, () => {
          flash(x, y, unit * 0.7, PINK)
          const size = unit * 0.82
          for (const [dx, dy] of sheep) dots.push({ fromX: x, fromY: y, x: x + dx * size, y: y + dy * size, age: 0, fly: between(0.55, 0.8), until: between(1.05, 1.3), size: between(8, 13), color: Math.random() < 0.8 ? WHITE : PINK, seed: Math.random() * 9 })
        })
      },
    })

    const ink = words.getContext('2d', { willReadFrequently: true })!
    ink.setTransform(scale, 0, 0, scale, 0, 0)
    const box = setGreeting(ink, width, height)
    ink.font = box.font
    ink.fillStyle = box.fill
    const type = (glyph: Glyph) => ink.fillText(glyph.char, glyph.x, glyph.y)
    // set everything once to learn where the letters are, then start from a blank page
    box.glyphs.forEach(type)
    const letters = pointsOf(words, width > height ? 2000 : 1300)
    ink.clearRect(0, 0, width, height)
    const glyphAt = (x: number, y: number) => {
      const line = Math.floor((y - box.top) / box.leading - 0.02)
      const off = (glyph: Glyph) => Math.abs(glyph.x + glyph.width / 2 - x) + Math.abs(glyph.line - line) * width
      return box.glyphs.reduce((best, glyph) => (off(glyph) < off(best) ? glyph : best))
    }
    for (const glyph of box.glyphs) {
      cues.push({ at: glyph.at, run: () => { type(glyph); flash(glyph.x + glyph.width / 2, glyph.y - box.size * 0.25, box.size * 0.9, ROSE) } })
    }
    for (const start of [0.2, 0.5, 0.8]) {
      cues.push({
        at: 2.3,
        run: () => {
          const x = width * start
          const y = height * (start === 0.5 ? 0.3 : 0.36)
          launch(x, y, start === 0.5 ? WHITE : PINK, () => {
            burst(x, y, unit * 0.2, start === 0.5 ? BLUSH : PINK)
            for (const [px, py] of letters) {
              const toX = px / scale
              const toY = py / scale
              if (Math.min(2, Math.floor((toX / width) * 3)) !== Math.round((start - 0.2) / 0.3)) continue
              const depth = (toY - box.top) / box.height + between(-0.12, 0.12)
              dots.push({ fromX: x, fromY: y, x: toX, y: toY, age: 0, fly: Math.max(0.35, glyphAt(toX, toY).at - LETTERS + between(-0.05, 0.12)), until: END - LETTERS + between(-0.1, 0.15), size: between(6, 11), color: depth < 0.6 ? WHITE : BLUSH, seed: Math.random() * 9 })
            }
          })
        },
      })
    }

    let clock = 0
    let last = performance.now()
    const glow = (x: number, y: number, size: number, color: number, alpha: number) => {
      pen.globalAlpha = Math.max(0, Math.min(1, alpha))
      pen.drawImage(sprites[color], x - size / 2, y - size / 2, size, size)
    }

    const draw = (now: number) => {
      const step = Math.min(0.05, (now - last) / 1000)
      last = now
      const before = clock
      clock += step
      for (const { at, run } of cues) if (at >= before && at < clock) run()

      pen.setTransform(scale, 0, 0, scale, 0, 0)
      pen.clearRect(0, 0, width, height)
      pen.globalCompositeOperation = 'lighter'
      pen.lineCap = 'round'

      flashes = flashes.filter((item) => (item.age += step) < 1.1)
      for (const item of flashes) glow(item.x, item.y, item.size * (1 + easeOut(item.age / 1.1)), item.color, 0.6 * (1 - item.age / 1.1) ** 2)

      const landed: Rocket[] = []
      rockets = rockets.filter((rocket) => {
        rocket.age += step
        if (rocket.age >= rocket.time) { landed.push(rocket); return false }
        const place = (age: number) => rocket.fromY + (rocket.y - rocket.fromY) * (1 - (1 - Math.max(0, age) / rocket.time) ** 2)
        pen.strokeStyle = `rgb(${palette[rocket.color]})`
        for (let i = 0; i < 12; i++) {
          pen.globalAlpha = 0.6 * (1 - i / 12) ** 2
          pen.lineWidth = 3 - i * 0.2
          pen.beginPath()
          pen.moveTo(rocket.x, place(rocket.age - i * 0.016))
          pen.lineTo(rocket.x, place(rocket.age - (i + 1) * 0.016))
          pen.stroke()
        }
        glow(rocket.x, place(rocket.age), 30, rocket.color, 0.95)
        return true
      })
      for (const rocket of landed) rocket.burst()

      sparks = sparks.filter((spark) => (spark.age += step) < spark.life)
      for (const spark of sparks) {
        const slow = Math.exp(-spark.drag * step)
        spark.vx *= slow
        spark.vy = spark.vy * slow + 75 * step
        spark.x += spark.vx * step
        spark.y += spark.vy * step
        const left = 1 - spark.age / spark.life
        pen.globalAlpha = left * 0.5
        pen.strokeStyle = `rgb(${palette[spark.color]})`
        pen.lineWidth = 2
        pen.beginPath()
        pen.moveTo(spark.x, spark.y)
        pen.lineTo(spark.x - spark.vx * 0.14, spark.y - spark.vy * 0.14)
        pen.stroke()
        glow(spark.x, spark.y, spark.size * (0.6 + left * 0.6), spark.color, left * (0.75 + 0.25 * Math.sin(spark.age * 30 + spark.size)))
      }

      dots = dots.filter((dot) => (dot.age += step) < dot.until + 1.1)
      for (const dot of dots) {
        const there = easeOut(Math.min(1, dot.age / dot.fly))
        const falling = Math.max(0, dot.age - dot.until)
        const x = dot.fromX + (dot.x - dot.fromX) * there + Math.sin(dot.seed * 7) * 90 * falling
        const y = dot.fromY + (dot.y - dot.fromY) * there + (Math.cos(dot.seed * 5) * 40 + 150 * falling) * falling
        glow(x, y, dot.size, dot.color, (0.72 + 0.28 * Math.sin(dot.age * 9 + dot.seed)) * (1 - falling / 1.1))
      }

      // the cursor waits after the last key, blinking once the typing is done
      const typed = box.glyphs.findLast((glyph) => glyph.at <= clock)
      const done = clock - box.glyphs[box.glyphs.length - 1].at
      if (typed && clock < END - 0.2 && (done < 0.3 || done % 0.7 < 0.4)) {
        pen.globalAlpha = 0.95
        pen.fillStyle = `rgb(${palette[BLUSH]})`
        pen.shadowColor = `rgb(${palette[ROSE]})`
        pen.shadowBlur = 18
        pen.fillRect(typed.x + typed.width + box.size * 0.02, typed.y - box.size * 0.6, Math.max(3, box.size * 0.045), box.size * 0.68)
        pen.shadowBlur = 0
      }
      pen.globalAlpha = 1
      pen.globalCompositeOperation = 'source-over'

      words.style.opacity = String(Math.max(0, Math.min(1, (END - clock) / 0.3)))
      if (before < END && clock >= END) onEnd()
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
  }

  void prepare()

  return {
    launch: (x, y) => launch(x, y, Math.floor(Math.random() * palette.length), undefined, 0.4),
    stop: () => { stopped = true; cancelAnimationFrame(frame) },
  }
}
