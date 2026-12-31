import { templates } from './cards'
import type { CardDesign, Scene } from './cards'
import type { Pose } from './lambShapes'

export type Tone = 'white' | 'pink' | 'blue'
export type Move = 'leap' | 'sway' | 'graze' | 'nuzzle'

/** One lamb on a card. The picture is 1000 by 800 and sits at the top of a card that is 1000 by 1333. */
export type Sheep = {
  pose: Pose
  /** Middle of the lamb. */
  x: number
  y: number
  width: number
  tilt?: number
  flip?: boolean
  tone?: Tone
  move?: Move
}

export const MOST_SHEEP = 6
export const SMALLEST = 120
export const LARGEST = 1000
export const FIELD = { left: 0, right: 1000, top: 40, bottom: 1290 }

export const poses: { id: Pose; name: string }[] = [
  { id: 'leap', name: '폴짝' },
  { id: 'side', name: '걷기' },
  { id: 'stand', name: '서 있기' },
  { id: 'look', name: '풀 뜯기' },
]

export const tones: { id: Tone; name: string; color: string }[] = [
  { id: 'white', name: '하얀', color: '#ffffff' },
  { id: 'pink', name: '분홍', color: '#f9b9d6' },
  { id: 'blue', name: '하늘', color: '#a9c0fb' },
]

export const moveOf: Record<Pose, Move> = { leap: 'leap', side: 'sway', stand: 'sway', look: 'graze' }

const own: Record<Scene, Sheep[]> = {
  cloud: [{ pose: 'leap', x: 500, y: 397, width: 600 }],
  dawn: [{ pose: 'stand', x: 500, y: 482, width: 560 }],
  wine: [{ pose: 'leap', x: 500, y: 470, width: 590 }],
  ribbon: [{ pose: 'stand', x: 262, y: 537, width: 450, move: 'nuzzle' }, { pose: 'stand', x: 738, y: 537, width: 450, move: 'nuzzle', flip: true }],
  midnight: [{ pose: 'side', x: 545, y: 505, width: 560 }],
  flower: [{ pose: 'look', x: 500, y: 500, width: 580 }],
}

/** The lambs on a card: the sender's own arrangement, or the ones that belong to the picture. A photo starts without any. */
export function sheepOf(design: CardDesign): Sheep[] {
  if (design.sheep) return design.sheep
  if (design.image) return []
  return own[(templates.find((entry) => entry.id === design.templateId) ?? templates[0]).style]
}

const clamp = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value))

export function keepInside(sheep: Sheep): Sheep {
  return {
    ...sheep,
    x: Math.round(clamp(sheep.x, FIELD.left, FIELD.right)),
    y: Math.round(clamp(sheep.y, FIELD.top, FIELD.bottom)),
    width: Math.round(clamp(sheep.width, SMALLEST, LARGEST)),
    tilt: Math.round(((((sheep.tilt ?? 0) + 180) % 360) + 360) % 360 - 180),
  }
}

/** Lambs that arrive in a link can be anything, so only well-formed ones are let in. */
export function readSheep(value: unknown): Sheep[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value.slice(0, MOST_SHEEP).flatMap((entry: Partial<Sheep> | null) => {
    if (!entry || !poses.some(({ id }) => id === entry.pose)) return []
    if (![entry.x, entry.y, entry.width, entry.tilt ?? 0].every(Number.isFinite)) return []
    return [keepInside({
      pose: entry.pose!, x: entry.x!, y: entry.y!, width: entry.width!, tilt: entry.tilt, flip: entry.flip === true,
      tone: tones.some(({ id }) => id === entry.tone) ? entry.tone : undefined,
      move: entry.move === 'nuzzle' ? 'nuzzle' : undefined,
    })]
  })
}
