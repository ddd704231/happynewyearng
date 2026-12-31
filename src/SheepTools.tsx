import { FlipHorizontal2, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Lamb } from './Lamb'
import { LARGEST, MOST_SHEEP, SMALLEST, poses, tones } from './sheep'
import type { Sheep } from './sheep'

type SheepToolsProps = {
  /** The lamb being changed; none when the card has no lambs. */
  lamb?: Sheep
  count: number
  changed: boolean
  onChange: (changes: Partial<Sheep>) => void
  onAdd: () => void
  onRemove: () => void
  onRestore: () => void
}

export function SheepTools({ lamb, count, changed, onChange, onAdd, onRemove, onRestore }: SheepToolsProps) {
  return (
    <div className="sheep-tools" role="group" aria-label="양 꾸미기">
      <p>{lamb ? '양을 끌어서 옮기고, 동그란 점을 잡아 키우거나 돌려 보세요.' : '양이 모두 풀 뜯으러 갔어요. 다시 불러 볼까요?'}</p>
      {lamb && (
        <>
          <div className="sheep-row">
            {poses.map(({ id, name }) => (
              <button key={id} className="pose-button" aria-label={`${name} 양`} title={name} aria-pressed={lamb.pose === id} onClick={() => onChange({ pose: id, move: undefined })}><Lamb pose={id} tone={lamb.tone} /></button>
            ))}
            <div className="swatches">
              {tones.map(({ id, name, color }) => <button key={id} style={{ backgroundColor: color }} aria-label={`${name} 양`} aria-pressed={(lamb.tone ?? 'white') === id} onClick={() => onChange({ tone: id })} />)}
            </div>
          </div>
          <div className="sheep-row">
            <label>크기<input type="range" min={SMALLEST} max={LARGEST} step={10} value={lamb.width} onChange={(event) => onChange({ width: Number(event.target.value) })} /></label>
            <label>기울기<input type="range" min={-180} max={180} value={lamb.tilt ?? 0} onChange={(event) => onChange({ tilt: Number(event.target.value) })} /></label>
          </div>
        </>
      )}
      <div className="sheep-row">
        <button className="tool-button" disabled={count >= MOST_SHEEP} onClick={onAdd}><Plus size={17} />양 더하기</button>
        {lamb && <button className="tool-button" onClick={() => onChange({ flip: !lamb.flip })}><FlipHorizontal2 size={17} />뒤집기</button>}
        {lamb && <button className="tool-button" onClick={onRemove}><Trash2 size={17} />빼기</button>}
        {changed && <button className="tool-button" onClick={onRestore}><RotateCcw size={17} />양 처음대로</button>}
      </div>
    </div>
  )
}
