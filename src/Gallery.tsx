import { useState } from 'react'
import { Heart } from 'lucide-react'
import { sampleCards } from './cards'
import type { SavedCard } from './cards'
import { LambButton } from './LambButton'
import { Postcard } from './Postcard'

type GalleryProps = {
  savedCards: SavedCard[]
  liked: string[]
  onToggleLike: (name: string) => void
  onOpen: (card: SavedCard) => void
  onMake: () => void
}

export function Gallery({ savedCards, liked, onToggleLike, onOpen, onMake }: GalleryProps) {
  const [view, setView] = useState<'all' | 'mine'>('all')

  return (
    <main className="page">
      <div className="page-head">
        <h1 className="display">카드 모음</h1>
        <div className="segmented" role="group" aria-label="카드 골라 보기">
          <button aria-pressed={view === 'all'} onClick={() => setView('all')}>모두의 카드</button>
          <button aria-pressed={view === 'mine'} onClick={() => setView('mine')}>내 카드 ({savedCards.length})</button>
        </div>
      </div>

      {(view === 'mine' || savedCards.length > 0) && (
        <section className="gallery-section">
          <h2>내 카드</h2>
          {savedCards.length > 0 ? (
            <div className="gallery-grid">
              {savedCards.map((card) => (
                <button key={card.id} className="card-button" onClick={() => onOpen(card)}>
                  <Postcard design={card} />
                  <span className="card-label">고치기</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty"><p>양 한 마리, 양 두 마리, 카드는 아직 0장이에요.</p><LambButton onClick={onMake} /></div>
          )}
        </section>
      )}

      {view === 'all' && (
        <section className="gallery-section">
          <h2>모두의 카드</h2>
          <div className="gallery-grid">
            {sampleCards.map((card) => {
              const isLiked = liked.includes(card.name)
              return (
                <article key={card.name}>
                  <Postcard design={card.design} />
                  <div className="gallery-meta">
                    <span>{card.name}</span>
                    <button className="like-button" aria-pressed={isLiked} aria-label={`${card.name}의 카드 좋아요`} onClick={() => onToggleLike(card.name)}>
                      <Heart size={20} strokeWidth={1.6} fill={isLiked ? 'currentColor' : 'none'} /> {card.likes + (isLiked ? 1 : 0)}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </main>
  )
}
