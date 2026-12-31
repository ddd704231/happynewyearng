import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { LambButton } from './LambButton'
import { Postcard } from './Postcard'
import { readWall } from './everyone'
import type { WallCard } from './everyone'

type Page = Awaited<ReturnType<typeof readWall>>

/** Everyone's cards, to look at only. */
export function EveryonesCards({ mine, onMake }: { /** Ids of the cards that were hung up from this device. */ mine: string[]; onMake: () => void }) {
  const [cards, setCards] = useState<WallCard[]>([])
  const [next, setNext] = useState<Page['next']>()
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [open, setOpen] = useState<WallCard | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    let left = false
    readWall().then((page) => {
      if (left) return
      setCards(page.cards)
      setNext(page.next)
      setState('ready')
    }, () => { if (!left) setState('failed') })
    return () => { left = true }
  }, [])

  useEffect(() => { if (open) dialogRef.current?.showModal() }, [open])

  const readMore = async () => {
    setState('loading')
    try {
      const page = await readWall(next)
      setCards((current) => [...current, ...page.cards.filter(({ id }) => !current.some((card) => card.id === id))])
      setNext(page.next)
      setState('ready')
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      {cards.length > 0 && (
        <div className="gallery-grid">
          {cards.map((card) => (
            <article key={card.id}>
              <button className="card-button" aria-label={`${card.design.title} 크게 보기`} onClick={() => setOpen(card)}><Postcard design={card.design} /></button>
              {mine.includes(card.id) && <p className="card-label">내가 건 카드예요</p>}
            </article>
          ))}
        </div>
      )}
      <div className="wall-foot" role="status">
        {state === 'loading' && <p>양들이 카드를 물어 오는 중이에요.</p>}
        {state === 'failed' && <p>카드를 불러오지 못했어요.</p>}
        {state === 'failed' && <button className="text-button" onClick={readMore}>다시 불러오기</button>}
        {state === 'ready' && next && <button className="text-button" onClick={readMore}>더 보기</button>}
      </div>
      {state === 'ready' && cards.length === 0 && <div className="empty"><p>아직 걸린 카드가 없어요. 첫 카드를 걸어 보세양.</p><LambButton onClick={onMake} /></div>}

      {open && (
        <dialog ref={dialogRef} className="preview" aria-label={open.design.title} onClose={() => setOpen(null)} onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
          <Postcard design={open.design} />
          <button className="preview-close" aria-label="닫기" onClick={() => dialogRef.current?.close()}><X size={26} /></button>
        </dialog>
      )}
    </>
  )
}
