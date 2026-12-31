import { defaultDesign, skies } from './cards'
import type { CardDesign, Hung } from './cards'
import { readSheep } from './sheep'

/** The cards everyone can see. They live in Firestore; firestore.rules says who may do what. */
const host = (import.meta.env.VITE_WALL_HOST as string | undefined) ?? 'https://firestore.googleapis.com'
const documents = 'projects/happynewyear-9941f/databases/(default)/documents'

export type WallCard = { id: string; design: CardDesign; at: string }
export const PAGE = 24

async function call(action: 'commit' | 'runQuery', body: unknown) {
  const answer = await fetch(`${host}/v1/${documents}:${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  })
  if (!answer.ok) throw new Error(`The wall answered ${answer.status}`)
  return answer.json() as Promise<unknown>
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
const random = (length: number) => hex(crypto.getRandomValues(new Uint8Array(length)))

/** Hangs a card up for everyone. The key stays on this device and is the only way to take the card down. */
export async function hangUp({ templateId, title, message, signature, accent, paper, font, align, sheep, sky }: CardDesign): Promise<Hung> {
  const id = random(10), key = random(24)
  const lock = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))))
  const card = JSON.stringify({ templateId, title, message, signature, accent, paper, font, align, sheep, sky })
  await call('commit', { writes: [{
    update: { name: `${documents}/cards/${id}`, fields: { card: { stringValue: card }, lock: { stringValue: lock } } },
    updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
    currentDocument: { exists: false },
  }] })
  return { id, key }
}

/** Wipes the card first, which takes the key, and then clears away what is left. */
export async function takeDown({ id, key }: Hung) {
  const name = `${documents}/cards/${id}`
  try {
    await call('commit', { writes: [{ update: { name, fields: { key: { stringValue: key } } }, currentDocument: { exists: true } }] })
  } catch (error) {
    // gone already, for example because the owner of the site removed it
    if (error instanceof Error && error.message.endsWith('404')) return
    throw error
  }
  await call('commit', { writes: [{ delete: name }] }).catch(() => undefined)
}

const words = (value: unknown, limit: number) => (typeof value === 'string' ? value.slice(0, limit) : '')
const color = (value: unknown, otherwise: string) => (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : otherwise)

/** Anyone can write to the wall, so nothing on it is taken at its word. */
function readCard(text: string): CardDesign | null {
  try {
    const card = JSON.parse(text) as Partial<CardDesign> | null
    if (!card || !words(card.title, 30).trim()) return null
    return {
      templateId: Number(card.templateId),
      title: words(card.title, 30),
      message: words(card.message, 120),
      signature: words(card.signature, 36),
      accent: color(card.accent, defaultDesign.accent),
      paper: color(card.paper, defaultDesign.paper),
      font: words(card.font, 12),
      align: card.align === 'left' ? 'left' : 'center',
      sheep: readSheep(card.sheep),
      sky: skies.find(({ id }) => id === card.sky)?.id,
    }
  } catch {
    return null
  }
}

type Row = { document?: { name: string; fields: { card?: { stringValue?: string }; at?: { timestampValue?: string } } } }

/** The newest cards, or the ones that came before `last`. */
export async function readWall(last?: { id: string; at: string }) {
  const rows = await call('runQuery', { structuredQuery: {
    from: [{ collectionId: 'cards' }],
    orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }, { field: { fieldPath: '__name__' }, direction: 'DESCENDING' }],
    limit: PAGE,
    ...(last && { startAt: { before: false, values: [{ timestampValue: last.at }, { referenceValue: `${documents}/cards/${last.id}` }] } }),
  } }) as Row[]
  const found = rows.flatMap(({ document }) => document ? [{ id: document.name.split('/').at(-1)!, at: document.fields.at?.timestampValue ?? '', card: document.fields.card?.stringValue ?? '' }] : [])
  const cards: WallCard[] = found.flatMap(({ id, at, card }) => {
    const design = readCard(card)
    return design ? [{ id, at, design }] : []
  })
  return { cards, next: found.length === PAGE ? { id: found[PAGE - 1].id, at: found[PAGE - 1].at } : undefined }
}
