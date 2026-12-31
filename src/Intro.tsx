import { useEffect, useRef, useState } from 'react'
import { startFireworks } from './fireworks'

/** The opening fireworks. Pressing the sky sets off another one. */
export function Intro({ onDone }: { onDone: () => void }) {
  const skyRef = useRef<HTMLCanvasElement>(null)
  const wordsRef = useRef<HTMLCanvasElement>(null)
  const showRef = useRef<ReturnType<typeof startFireworks>>(null)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const show = startFireworks(skyRef.current!, wordsRef.current!, () => setLeaving(true))
    showRef.current = show
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setLeaving(true) }
    window.addEventListener('keydown', onKey)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      show.stop()
      window.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = ''
    }
  }, [])

  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(onDone, 1000)
    return () => clearTimeout(timer)
  }, [leaving, onDone])

  return (
    <div className={`intro${leaving ? ' intro-leaving' : ''}`} onPointerDown={(event) => showRef.current?.launch(event.clientX, event.clientY)}>
      <canvas ref={wordsRef} className="intro-words" role="img" aria-label="Happy New Year 2027" />
      <canvas ref={skyRef} aria-hidden="true" />
      <div className="intro-foot">
        <span>하늘을 누르면 불꽃이 더 터져요.</span>
        <button className="text-button" onPointerDown={(event) => event.stopPropagation()} onClick={() => setLeaving(true)}>건너뛰기</button>
      </div>
    </div>
  )
}
