import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { defaultDesign, skies, templateOf, withTemplate } from './cards'
import type { CardDesign, Hung, SavedCard, Template } from './cards'
import { Editor } from './Editor'
import { Flight } from './Flight'
import type { Trip } from './Flight'
import { Gallery } from './Gallery'
import { Home } from './Home'
import { Intro } from './Intro'
import { SnowField } from './SnowField'
import { readSheep } from './sheep'
import { hangUp, takeDown } from './everyone'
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

/** Everything about a card that others would see. */
const look = ({ templateId, title, message, signature, accent, paper, font, align, image, sheep, sky }: CardDesign) =>
  JSON.stringify([templateId, title, message, signature, accent, paper, font, align, image, sheep, sky])

const sharedDesign = getSharedDesign()
// Someone opening a card came for the card, and reduced motion means no fireworks.
const playIntro = !sharedDesign && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

function App() {
  const [design, setDesign] = useState<CardDesign | SavedCard>(sharedDesign ?? defaultDesign)
  const [view, setView] = useState<View>(sharedDesign ? 'editor' : 'home')
  const [savedCards, setSavedCards] = useState<SavedCard[]>(getSavedCards)
  const [notice, setNotice] = useState('')
  /** Something to do about the notice, such as taking the change back, for as long as it is up. */
  const [action, setAction] = useState<{ label: string; run: () => void } | null>(null)
  /** The card that is on its way to or from the wall. */
  const [busy, setBusy] = useState<string | null>(null)
  const [intro, setIntro] = useState(playIntro)
  /** A finished card on its way into the collection. */
  const [trip, setTrip] = useState<Trip | null>(null)
  const endTrip = useCallback(() => setTrip(null), [])
  const endIntro = useCallback(() => setIntro(false), [])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => { setNotice(''); setAction(null) }, action ? 8000 : 3600)
    return () => window.clearTimeout(timeout)
  }, [notice, action])

  const announce = (message: string) => { setAction(null); setNotice(message) }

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
    setAction({ label: '되돌리기', run: () => setDesign(design) })
  }

  const keepCards = (cards: SavedCard[]) => {
    localStorage.setItem('new-year-cards', JSON.stringify(cards))
    setSavedCards(cards)
  }

  /** Changes one kept card. Reads the collection afresh, because the wall can take a while to answer. */
  const changeCard = (id: string, hung: SavedCard['hung']) => keepCards(getSavedCards().map((card) => card.id === id ? { ...card, hung } : card))

  const hangCard = async (card: SavedCard) => {
    setBusy(card.id)
    try {
      const hung = await hangUp(card)
      changeCard(card.id, hung)
      setNotice('모두의 카드에 걸었어요.')
      setAction({ label: '되돌리기', run: () => { void takeCardDown({ ...card, hung }) } })
    } catch {
      announce('카드를 걸지 못했어요. 잠시 뒤 다시 해 주세요.')
    } finally {
      setBusy(null)
    }
  }

  const takeCardDown = async (card: SavedCard) => {
    if (!card.hung) return true
    setBusy(card.id)
    try {
      await takeDown(card.hung)
      changeCard(card.id, undefined)
      announce('이제 나만 볼 수 있어요.')
      return true
    } catch {
      announce('카드를 내리지 못했어요. 잠시 뒤 다시 해 주세요.')
      return false
    } finally {
      setBusy(null)
    }
  }

  const deleteCard = async (card: SavedCard) => {
    // the key goes with the card, so the card has to come off the wall first
    if (!await takeCardDown(card)) return
    const before = getSavedCards()
    keepCards(before.filter((entry) => entry.id !== card.id))
    setNotice('카드를 지웠어요.')
    setAction({ label: '되돌리기', run: () => keepCards(before) })
  }

  /** Puts the card in the collection. Gives it back, or nothing when there was no room. */
  const keepCard = (): SavedCard | null => {
    // a card opened from the collection, or one with the very same words, is the same card
    const sameWords = (card: SavedCard) => card.title === design.title && card.message === design.message && card.signature === design.signature
    const earlier = savedCards.find((card) => 'id' in design && card.id === design.id) ?? savedCards.find(sameWords)
    const item: SavedCard = { ...design, id: earlier?.id ?? String(Date.now()), savedAt: Date.now(), hung: earlier?.hung }
    try {
      keepCards([item, ...savedCards.filter((card) => card.id !== item.id && (card.hung || !sameWords(card)))].slice(0, 100))
    } catch {
      return null
    }
    if (earlier?.hung && look(earlier) !== look(item)) void hangAgain(item, earlier.hung)
    return item
  }

  /** A card on the wall that was changed is swapped for the new one. With a photo in it, it only comes down. */
  const hangAgain = async (card: SavedCard, old: Hung) => {
    setBusy(card.id)
    try {
      await takeDown(old)
      changeCard(card.id, undefined)
      if (!card.image) changeCard(card.id, await hangUp(card))
      announce(card.image ? '사진이 들어가서 모두의 카드에서는 내렸어요.' : '모두의 카드도 새로 바꿔 걸었어요.')
    } catch {
      announce('모두의 카드는 바꾸지 못했어요. 카드 모음에서 다시 해 주세요.')
    } finally {
      setBusy(null)
    }
  }

  /** Says that a card was kept, and offers to show it to everyone. */
  const announceKept = (message: string, card: SavedCard) => {
    setNotice(message)
    setAction(card.image || card.hung ? null : { label: '모두에게 보여주기', run: () => { void hangCard(card) } })
  }

  const saveCard = () => {
    const kept = keepCard()
    if (kept) announceKept('내 카드에 고이 넣어 뒀어요.', kept)
    else announce(savedCards.length ? '저장 공간이 가득 찼어요. 카드 모음에서 안 쓰는 카드를 지우고 다시 해 주세요.' : '이 브라우저에서는 보관할 수 없어요. 이미지로 저장해 주세요.')
    return kept !== null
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
        {view === 'editor' && <Editor design={design} onChange={updateDesign} onPickScene={pickScene} onReset={() => { setDesign(defaultDesign); announce('처음으로 되돌렸어요.') }} onSave={saveCard} onKeep={keepCard} onKept={announceKept} onSendOff={sendOff} onNotice={announce} />}
        {view === 'gallery' && (
          <Gallery
            savedCards={savedCards}
            busy={busy}
            onDelete={deleteCard}
            onHang={hangCard}
            onTakeDown={takeCardDown}
            onOpen={(card) => { setDesign(card); go('editor') }}
            onMake={() => go('editor')}
          />
        )}

        {view === 'snow' && <SnowField onWrite={(wish) => { setDesign((current) => ({ ...current, ...wish, id: undefined })); go('editor') }} />}

        {view !== 'snow' && <footer className="colophon"><span>복많이받양, 2027</span>{view === 'home' && <button className="replay" onClick={() => { window.scrollTo(0, 0); setIntro(true) }}>불꽃놀이 다시 보기</button>}<span>보여주기를 누르지 않은 카드는 이 기기에만 남아요.</span></footer>}
        {trip && <Flight key={trip.id} trip={trip} onDone={endTrip} />}
        {notice && <div className="toast" role="status">{notice}{action && <button className="toast-undo" onClick={() => { setAction(null); setNotice(''); action.run() }}>{action.label}</button>}<button onClick={() => announce('')} aria-label="닫기"><X size={18} /></button></div>}
      </div>
    </>
  )
}

export default App
