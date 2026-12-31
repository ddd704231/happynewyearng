import { useRef } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { Lamb } from './Lamb'
import { keepInside, moveOf } from './sheep'
import type { Sheep } from './sheep'

export type Herding = {
  selected: number | null
  onSelect: (index: number | null) => void
  onChange: (index: number, changes: Partial<Sheep>) => void
  onRemove: (index: number) => void
}

/** The lamb fills 72% of its picture; the rest is room for its glow. */
const FILL = 0.72

type Grip = { index: number; turning: boolean; x: number; y: number; from: Sheep; scale: number; middleX: number; middleY: number }

const steps: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** The lambs of a card. With `herding` they can be dragged, and turned or resized by the handle at their corner. */
export function Flock({ sheep, herding }: { sheep: Sheep[]; herding?: Herding }) {
  const fieldRef = useRef<HTMLDivElement>(null)
  const grip = useRef<Grip>(null)

  const grab = (event: PointerEvent<HTMLElement>, index: number, turning: boolean) => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    const field = fieldRef.current!.getBoundingClientRect()
    const scale = 1000 / field.width
    const from = sheep[index]
    grip.current = { index, turning, x: event.clientX, y: event.clientY, from, scale, middleX: field.left + from.x / scale, middleY: field.top + from.y / scale }
    herding?.onSelect(index)
  }

  const drag = (event: PointerEvent<HTMLElement>) => {
    const held = grip.current
    if (!held) return
    const { from, scale, middleX, middleY } = held
    if (!held.turning) {
      const { x, y } = keepInside({ ...from, x: from.x + (event.clientX - held.x) * scale, y: from.y + (event.clientY - held.y) * scale })
      herding?.onChange(held.index, { x, y })
      return
    }
    const reach = (x: number, y: number) => Math.hypot(x - middleX, y - middleY)
    const angle = (x: number, y: number) => (Math.atan2(y - middleY, x - middleX) * 180) / Math.PI
    const { width, tilt } = keepInside({
      ...from,
      width: (from.width * reach(event.clientX, event.clientY)) / Math.max(1, reach(held.x, held.y)),
      tilt: (from.tilt ?? 0) + angle(event.clientX, event.clientY) - angle(held.x, held.y),
    })
    // a lamb that is nearly level snaps level
    herding?.onChange(held.index, { width, tilt: Math.abs(tilt!) < 4 ? 0 : tilt })
  }

  const release = () => { grip.current = null }

  const nudge = (event: KeyboardEvent, index: number) => {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      herding?.onRemove(index)
      return
    }
    const step = steps[event.key]
    if (!step) return
    event.preventDefault()
    const far = event.shiftKey ? 50 : 10
    const { x, y } = keepInside({ ...sheep[index], x: sheep[index].x + step[0] * far, y: sheep[index].y + step[1] * far })
    herding?.onChange(index, { x, y })
  }

  return (
    <div className="flock-field" ref={fieldRef}>
      {sheep.map(({ pose, x, y, width, tilt = 0, flip, tone, move }, index) => (
        <div key={index} className="scene-lamb" style={{ left: `${x / 10}%`, top: `${y / 8}%`, width: `${width / FILL / 10}%`, transform: `translate(-50%, -50%) rotate(${tilt}deg)` }}>
          <div style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
            <div className={`lamb-body move-${move ?? moveOf[pose]}`}><Lamb pose={pose} tone={tone} /></div>
          </div>
          {herding && (
            <div className={`lamb-grip${herding.selected === index ? ' lamb-held' : ''}`}>
              <button aria-label={`${index + 1}번 양. 끌거나 화살표 키로 옮기기`} aria-pressed={herding.selected === index} onPointerDown={(event) => grab(event, index, false)} onPointerMove={drag} onPointerUp={release} onPointerCancel={release} onFocus={() => herding.onSelect(index)} onKeyDown={(event) => nudge(event, index)} />
              {herding.selected === index && <span className="lamb-handle" onPointerDown={(event) => grab(event, index, true)} onPointerMove={drag} onPointerUp={release} onPointerCancel={release} />}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
