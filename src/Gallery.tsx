import { useState } from 'react'
import type { SavedCard } from './cards'
import { LambButton } from './LambButton'
import { Postcard } from './Postcard'
import { EveryonesCards } from './EveryonesCards'

type GalleryProps = {
  savedCards: SavedCard[]
  /** The card that is on its way to or from the wall. */
  busy: string | null
  onOpen: (card: SavedCard) => void
  onDelete: (card: SavedCard) => void
  onHang: (card: SavedCard) => void
  onTakeDown: (card: SavedCard) => void
  onMake: () => void
}

/** The cards kept in this browser, and the ones people chose to show to everyone. */
export function Gallery({ savedCards, busy, onOpen, onDelete, onHang, onTakeDown, onMake }: GalleryProps) {
  const [everyone, setEveryone] = useState(false)
  return (
    <main className="page">
      <div className="page-head">
        <h1 className="display">카드 모음</h1>
        <div className="segmented" role="group" aria-label="어떤 카드를 볼까요">
          <button aria-pressed={!everyone} onClick={() => setEveryone(false)}>내 카드</button>
          <button aria-pressed={everyone} onClick={() => setEveryone(true)}>모두의 카드</button>
        </div>
      </div>
      {everyone ? <EveryonesCards mine={savedCards.flatMap(({ hung }) => hung ? [hung.id] : [])} onMake={onMake} /> : savedCards.length > 0 ? (
        <div className="gallery-grid">
          {savedCards.map((card) => (
            <article key={card.id}>
              <button className="card-button" aria-label={`${card.title} 고치기`} onClick={() => onOpen(card)}><Postcard design={card} /></button>
              <div className="gallery-meta">
                <button className="text-button" onClick={() => onOpen(card)}>고치기</button>
                <button className="text-button" disabled={busy !== null} onClick={() => onDelete(card)}>지우기</button>
              </div>
              {card.image
                ? <p className="gallery-note">사진이 든 카드는 나만 볼 수 있어요.</p>
                : <button className="text-button" disabled={busy !== null} onClick={() => card.hung ? onTakeDown(card) : onHang(card)}>{busy === card.id ? '잠시만요…' : card.hung ? '그만 보여주기' : '모두에게 보여주기'}</button>}
            </article>
          ))}
        </div>
      ) : (
        <div className="empty"><p>양 한 마리, 양 두 마리, 카드는 아직 0장이에요.</p><LambButton onClick={onMake} /></div>
      )}
    </main>
  )
}
