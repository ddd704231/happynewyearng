import type { SavedCard } from './cards'
import { LambButton } from './LambButton'
import { Postcard } from './Postcard'

type GalleryProps = {
  savedCards: SavedCard[]
  onOpen: (card: SavedCard) => void
  onDelete: (card: SavedCard) => void
  onMake: () => void
}

/** The cards kept in this browser. */
export function Gallery({ savedCards, onOpen, onDelete, onMake }: GalleryProps) {
  return (
    <main className="page">
      <div className="page-head"><h1 className="display">카드 모음</h1></div>
      {savedCards.length > 0 ? (
        <div className="gallery-grid">
          {savedCards.map((card) => (
            <article key={card.id}>
              <button className="card-button" aria-label={`${card.title} 고치기`} onClick={() => onOpen(card)}><Postcard design={card} /></button>
              <div className="gallery-meta">
                <button className="text-button" onClick={() => onOpen(card)}>고치기</button>
                <button className="text-button" onClick={() => onDelete(card)}>지우기</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty"><p>양 한 마리, 양 두 마리, 카드는 아직 0장이에요.</p><LambButton onClick={onMake} /></div>
      )}
    </main>
  )
}
