import { useState } from 'react'
import { Lamb } from './Lamb'
import type { Pose } from './lambShapes'

const replies = [
  '메에.',
  '좋은 일만 양껏 생기길.',
  '저 세다가 잠드셨죠?',
  '저 만지면 말랑해요.',
  '연하장 한 장 써 보실래요?',
]

const lambs: { pose: Pose; label: string }[] = [
  { pose: 'leap', label: '첫 번째 양 쓰다듬기' },
  { pose: 'side', label: '두 번째 양 쓰다듬기' },
  { pose: 'look', label: '세 번째 양 쓰다듬기' },
  { pose: 'stand', label: '네 번째 양 쓰다듬기' },
  { pose: 'leap', label: '다섯 번째 양 쓰다듬기' },
]

/** Lambs out on the hills. Each hops when pressed and says something underneath. */
export function Lambs() {
  const [said, setSaid] = useState({ count: 0, lamb: 0 })

  const hop = (lamb: HTMLElement, index: number) => {
    setSaid(({ count }) => ({ count: count + 1, lamb: index }))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    lamb.animate([
      { translate: '0 0', rotate: '0deg' },
      { translate: '0 -22%', rotate: '-7deg', offset: 0.45 },
      { translate: '0 0', rotate: '0deg' },
    ], { duration: 700, easing: 'cubic-bezier(.4, 0, .3, 1)' })
  }

  return (
    <div className="flock">
      {lambs.map(({ pose, label }, index) => (
        <button key={label} className={`lamb lamb-${index + 1}`} aria-label={label} onClick={(event) => hop(event.currentTarget, index)}><Lamb pose={pose} /></button>
      ))}
      <p className={`sky-reply said-${said.lamb + 1}`} role="status" key={said.count}>{said.count > 0 && replies[(said.count - 1) % replies.length]}</p>
    </div>
  )
}
