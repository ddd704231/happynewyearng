import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { defaultDesign, skies, templateOf, withTemplate } from './cards'
import type { CardDesign, SavedCard, Template } from './cards'
import { Editor } from './Editor'
import { Flight } from './Flight'
import type { Trip } from './Flight'
import { Gallery } from './Gallery'
import { Home } from './Home'
import { Intro } from './Intro'
import { SnowField } from './SnowField'
import { readSheep } from './sheep'
import './App.css'

type View = 'home' | 'editor' | 'gallery' | 'snow'

function getSharedDesign(): CardDesign | null {
  const shared = new URLSearchParams(window.location.search).get('card')
  if (!shared) return null
  try {
    // Links made before the payload was escaped can arrive with "+" read as a space.
    const decoded = JSON.parse(decodeURIComponent(escape(window.atob(shared.replaceAll(' ', '+'))))) as Partial<CardDesign>
    if (typeof decoded.title !== 'string' || typeof decoded.message !== 'string') return null
    return { ...defaultDesign, ...decoded, sheep: readSheep(decoded.sheep), sky: skies.find(({ id }) => id === decoded.sky)?.id }
  } catch {
    return null
  }
}

function getSavedCards(): SavedCard[] {
  try {
    return JSON.parse(localStorage.getItem('new-year-cards') ?? '[]') as SavedCard[]
  } catch {
    return []
  }
}

const sharedDesign = getSharedDesign()
// Someone opening a card came for the card, and reduced motion means no fireworks.
const playIntro = !sharedDesign && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

function App() {
  const [design, setDesign] = useState<CardDesign | SavedCard>(sharedDesign ?? defaultDesign)
  const [view, setView] = useState<View>(sharedDesign ? 'editor' : 'home')
  const [savedCards, setSavedCards] = useState<SavedCard[]>(getSavedCards)
  const [notice, setNotice] = useState('')
  /** Takes back the last change, for as long as the notice is up. */
  const [undo, setUndo] = useState<(() => void) | null>(null)
  const [intro, setIntro] = useState(playIntro)
  /** A finished card on its way into the collection. */
  const [trip, setTrip] = useState<Trip | null>(null)
  const endTrip = useCallback(() => setTrip(null), [])
  const endIntro = useCallback(() => setIntro(false), [])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => { setNotice(''); setUndo(null) }, undo ? 8000 : 3600)
    return () => window.clearTimeout(timeout)
  }, [notice, undo])

  const announce = (message: string) => { setUndo(null); setNotice(message) }

  const updateDesign = (changes: Partial<CardDesign>) => setDesign((current) => ({ ...current, ...changes }))

  const go = (next: View) => {
    setView(next)
    window.scrollTo(0, 0)
  }

  const pickScene = (template: Template) => {
    const plain = { ...design, ...withTemplate(design, templateOf(design)), image: undefined, sheep: null, sky: null }
    const decorated = JSON.stringify({ ...design, sheep: design.sheep ?? null, sky: design.sky ?? null }) !== JSON.stringify(plain)
    setDesign(withTemplate(design, template))
    if (!decorated) return
    setNotice('그림을 처음 모습으로 바꿨어요.')
    setUndo(() => () => setDesign(design))
  }

  const keepCards = (cards: SavedCard[]) => {
    localStorage.setItem('new-year-cards', JSON.stringify(cards))
    setSavedCards(cards)
  }

  const deleteCard = (card: SavedCard) => {
    keepCards(savedCards.filter((entry) => entry.id !== card.id))
    setNotice('카드를 지웠어요.')
    setUndo(() => () => keepCards(savedCards))
  }

  /** Puts the card in the collection. Says whether there was room for it. */
  const keepCard = () => {
    // a card opened from the collection, or one with the very same words, is the same card
    const opened = 'id' in design ? design.id : undefined
    const same = (card: SavedCard) => card.id === opened || (card.title === design.title && card.message === design.message && card.signature === design.signature)
    const item: SavedCard = { ...design, id: opened ?? String(Date.now()), savedAt: Date.now() }
    try {
      keepCards([item, ...savedCards.filter((card) => !same(card))].slice(0, 100))
      return true
    } catch {
      return false
    }
  }

  const saveCard = () => {
    const kept = keepCard()
    if (kept) announce('내 카드에 고이 넣어 뒀어요.')
    else announce(savedCards.length ? '저장 공간이 가득 찼어요. 카드 모음에서 안 쓰는 카드를 지우고 다시 해 주세요.' : '이 브라우저에서는 보관할 수 없어요. 이미지로 저장해 주세요.')
    return kept
  }

  const sendOff = (from: DOMRect) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setTrip({ id: Date.now(), design, from })
  }

  return (
    <>
      {intro && <Intro onDone={endIntro} />}
      <div className={`app app-${view}`} inert={intro}>
        <header className="masthead">
          <button className="wordmark" onClick={() => go('home')} aria-label="복많이받양 홈">복많이받양</button>
          <nav aria-label="주 메뉴">
            <button aria-current={view === 'editor' ? 'page' : undefined} onClick={() => go('editor')}>연하장 만들기</button>
            <button data-collection aria-current={view === 'gallery' ? 'page' : undefined} onClick={() => go('gallery')}>카드 모음</button>
            <button aria-current={view === 'snow' ? 'page' : undefined} onClick={() => go('snow')}>눈 굴리기</button>
          </nav>
        </header>

        {view === 'home' && <Home onMake={() => go('editor')} onRoll={() => go('snow')} onPickScene={(template) => { pickScene(template); go('editor') }} />}
        {view === 'editor' && <Editor design={design} onChange={updateDesign} onPickScene={pickScene} onReset={() => { setDesign(defaultDesign); announce('처음으로 되돌렸어요.') }} onSave={saveCard} onKeep={keepCard} onSendOff={sendOff} onNotice={announce} />}
        {view === 'gallery' && (
          <Gallery
            savedCards={savedCards}
            onDelete={deleteCard}
            onOpen={(card) => { setDesign(card); go('editor') }}
            onMake={() => go('editor')}
          />
        )}

        {view === 'snow' && <SnowField onWrite={(wish) => { setDesign((current) => ({ ...current, ...wish, id: undefined })); go('editor') }} />}

        {view !== 'snow' && <footer className="colophon"><span>복많이받양, 2027</span>{view === 'home' && <button className="replay" onClick={() => { window.scrollTo(0, 0); setIntro(true) }}>불꽃놀이 다시 보기</button>}<span>보관한 카드는 이 기기에만 남아요.</span></footer>}
        {trip && <Flight key={trip.id} trip={trip} onDone={endTrip} />}
        {notice && <div className="toast" role="status">{notice}{undo && <button className="toast-undo" onClick={() => { undo(); setUndo(null); setNotice('') }}>되돌리기</button>}<button onClick={() => announce('')} aria-label="닫기"><X size={18} /></button></div>}
      </div>
    </>
  )
}

export default App
