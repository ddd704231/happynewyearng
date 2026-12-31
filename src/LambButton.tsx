import { Lamb } from './Lamb'

/** The way into the card studio: a small pink lamb. */
export function LambButton({ onClick }: { onClick: () => void }) {
  return <button className="lamb-button" aria-label="연하장 만들기" onClick={onClick}><Lamb pose="leap" tone="pink" /></button>
}
