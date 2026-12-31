import { useEffect, useRef } from 'react'

type Flake = { x: number; y: number; size: number; speed: number; sway: number; phase: number; alpha: number; /** Where it settles, as a part of the height. */ ground: number }

const between = (from: number, to: number) => from + Math.random() * (to - from)

/** A soft, slightly crumbly dot, like chalk pressed on paper. */
function flakeSprite() {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const pen = sprite.getContext('2d')!
  const glow = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [at, alpha] of [[0, 1], [0.36, 0.95], [0.5, 0.42], [0.7, 0.14], [1, 0]]) glow.addColorStop(at, `rgba(255,255,255,${alpha})`)
  pen.fillStyle = glow
  pen.fillRect(0, 0, 64, 64)
  pen.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 90; i++) {
    pen.globalAlpha = between(0.08, 0.35)
    pen.fillRect(between(8, 54), between(8, 54), 2.5, 2.5)
  }
  return sprite
}

/** Snow that drifts down and settles on the hills. It rests while it is off screen. */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const pen = canvas.getContext('2d')!
    const sprite = flakeSprite()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let flakes: Flake[] = []
    let frame = 0
    let last = 0
    let clock = 0

    const make = (y: number): Flake => {
      // far flakes are small, faint and slow; near ones are large and quick
      const near = Math.random() ** 2.2
      return { x: between(-0.03, 1.03) * width, y, size: 5 + near * 20 + between(0, 3), speed: 16 + near * 38 + between(0, 8), sway: between(6, 16) + near * 14, phase: between(0, 6.3), alpha: between(0.45, 0.7) + near * 0.3, ground: between(0.66, 0.97) }
    }

    const paint = () => {
      pen.clearRect(0, 0, width, height)
      for (const flake of flakes) {
        const left = flake.ground * height - flake.y
        pen.globalAlpha = Math.min(1, flake.alpha) * Math.max(0, Math.min(1, left / 60))
        const x = flake.x + Math.sin(clock * 0.7 + flake.phase) * flake.sway
        pen.drawImage(sprite, x - flake.size / 2, flake.y - flake.size / 2, flake.size, flake.size)
      }
    }

    const fit = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5)
      const before = { width, height }
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      pen.setTransform(scale, 0, 0, scale, 0, 0)
      const count = Math.min(240, Math.round((width * height) / 9000))
      if (before.width) for (const flake of flakes) { flake.x *= width / before.width; flake.y *= height / before.height }
      flakes = Array.from({ length: count }, (_, index) => flakes[index] ?? make(Math.random() * height * 0.95))
      paint()
    }

    const fall = (now: number) => {
      const step = Math.min(0.05, (now - last) / 1000)
      last = now
      clock += step
      const breeze = 7 + Math.sin(clock * 0.23) * 9
      flakes = flakes.map((flake) => {
        flake.y += flake.speed * step
        flake.x += breeze * step * (flake.size / 14)
        if (flake.x > width + 40) flake.x = -40
        return flake.y > flake.ground * height ? make(-20) : flake
      })
      paint()
      frame = requestAnimationFrame(fall)
    }

    const resizing = new ResizeObserver(fit)
    resizing.observe(canvas)
    const watching = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (!entry.isIntersecting || still) return
      last = performance.now()
      frame = requestAnimationFrame(fall)
    })
    watching.observe(canvas)
    return () => {
      cancelAnimationFrame(frame)
      resizing.disconnect()
      watching.disconnect()
    }
  }, [])

  return <canvas ref={ref} className="snow" aria-hidden="true" />
}
