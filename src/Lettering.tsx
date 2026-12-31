import type { CSSProperties } from 'react'
import { Lamb } from './Lamb'
import sae from './art/syllable-1.webp'
import hae from './art/syllable-2.webp'
import bok from './art/syllable-3.webp'
import man from './art/syllable-4.webp'
import i from './art/syllable-5.webp'
import bat from './art/syllable-6.webp'
import eu from './art/syllable-7.webp'
import se from './art/syllable-8.webp'
import yang from './art/syllable-9.webp'

/* Every syllable is 400 units tall and its picture has a margin of 90 for the glow. */
const syllables = {
  새: { src: sae, width: 352 }, 해: { src: hae, width: 348 }, 복: { src: bok, width: 393 },
  많: { src: man, width: 385 }, 이: { src: i, width: 314 }, 받: { src: bat, width: 383 },
  으: { src: eu, width: 378 }, 세: { src: se, width: 350 }, 양: { src: yang, width: 373 },
}
type Item = keyof typeof syllables | ' ' | 'lamb'

const TALL = 400
const MARGIN = 90
const GAP = 30
const SPACE = 120
const LEADING = 460
const LAMB = 450
/** The lamb fills 72% of its picture. */
const LAMB_PICTURE = LAMB / 0.72
const LAMB_HEIGHT = LAMB_PICTURE * (665 / 900)

const widthOf = (item: Item) => (item === ' ' ? SPACE : (item === 'lamb' ? LAMB + 20 : syllables[item].width) + GAP)

function Setting({ className, lines }: { className: string; lines: Item[][] }) {
  const natural = (line: Item[]) => line.reduce((sum, item) => sum + widthOf(item), -GAP)
  const full = Math.max(...lines.map(natural)) + MARGIN * 2
  const height = LEADING * (lines.length - 1) + TALL + MARGIN * 2
  return (
    <div className={`setting ${className}`} style={{ '--ratio': full / height } as CSSProperties}>
      {lines.map((line, row) => {
        let x = (full - natural(line)) / 2
        return line.map((item, index) => {
          const left = x
          x += widthOf(item)
          if (item === ' ') return null
          const lamb = item === 'lamb'
          const width = lamb ? LAMB_PICTURE : syllables[item].width + MARGIN * 2
          const top = lamb ? MARGIN + row * LEADING + (TALL - LAMB_HEIGHT) / 2 : row * LEADING
          const start = lamb ? left + 20 - (LAMB_PICTURE - LAMB) / 2 : left - MARGIN
          const order = row * 5 + index
          return (
            <span key={index} className="floating" style={{ left: `${(start / full) * 100}%`, top: `${(top / height) * 100}%`, width: `${(width / full) * 100}%`, animationDuration: `${3.2 + (order * 0.73) % 1.7}s`, animationDelay: `${-((order * 1.37) % 4)}s` }}>
              {lamb ? <Lamb pose="leap" /> : <img src={syllables[item].src} alt="" draggable={false} />}
            </span>
          )
        })
      })}
    </div>
  )
}

/** 새해 복 많이 받으세양, every syllable bobbing in its own time. Two lines on wide screens, three on tall ones. */
export function Lettering() {
  return (
    <h1 className="lettering" aria-label="새해 복 많이 받으세양">
      <Setting className="setting-wide" lines={[['새', '해', ' ', '복', ' ', '많', '이'], ['받', '으', '세', '양', 'lamb']]} />
      <Setting className="setting-tall" lines={[['새', '해', ' ', '복'], ['많', '이', 'lamb'], ['받', '으', '세', '양']]} />
    </h1>
  )
}
