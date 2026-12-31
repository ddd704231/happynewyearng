import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ChangeEvent } from 'react'
import { AlignCenter, AlignLeft, Minus, Plus, X } from 'lucide-react'
import { defaultDesign, inks, papers, skies, templates, withTemplate } from './cards'
import type { CardDesign, SavedCard, Template } from './cards'
import { Postcard } from './Postcard'
import { SheepTools } from './SheepTools'
import { SavePicture } from './SavePicture'
import { byTouch, cardLink, drawCard, fileName, readPhoto } from './saving'
import { MOST_SHEEP, sheepOf } from './sheep'
import type { Sheep } from './sheep'

type EditorProps = {
  design: CardDesign
  onChange: (changes: Partial<CardDesign>) => void
  onPickScene: (template: Template) => void
  onReset: () => void
  onSave: () => boolean
  /** Puts the card in the collection without a word. */
  onKeep: () => SavedCard | null
  onKept: (message: string, card: SavedCard) => void
  /** Lets a lamb carry the card off, from where it lies. */
  onSendOff: (from: DOMRect) => void
  onNotice: (message: string) => void
}

const typeStyles = [
  { id: 'poster', name: '명조', family: 'Eulyoo, "Nanum Myeongjo", serif' },
  { id: 'sans', name: '고딕', family: '"Gothic A1", sans-serif' },
  { id: 'serif', name: '바탕', family: '"Gowun Batang", serif' },
  { id: 'rounded', name: '돋움', family: '"Gowun Dodum", sans-serif' },
]

/** On a small screen the words are typed on the card, so that nothing has to be scrolled back and forth. */
const phone = window.matchMedia('(max-width: 720px)')
const watchPhone = (onChange: () => void) => {
  phone.addEventListener('change', onChange)
  return () => phone.removeEventListener('change', onChange)
}

export function Editor({ design, onChange, onPickScene, onReset, onSave, onKeep, onKept, onSendOff, onNotice }: EditorProps) {
  const onPhone = useSyncExternalStore(watchPhone, () => phone.matches)
  const [zoom, setZoom] = useState(100)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [drawing, setDrawing] = useState(false)
  /** The finished picture, waiting to be kept. */
  const [picture, setPicture] = useState<{ drawn: string; kept: SavedCard | null } | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (previewOpen) dialogRef.current?.showModal()
  }, [previewOpen])

  const sheep = sheepOf(design)
  // the tools act on the lamb that was touched last, or the first one
  const current = selected !== null && selected < sheep.length ? selected : 0

  const changeSheep = (index: number, changes: Partial<Sheep>) => onChange({ sheep: sheep.map((lamb, at) => at === index ? { ...lamb, ...changes } : lamb) })
  const removeSheep = (index: number) => {
    onChange({ sheep: sheep.filter((_, at) => at !== index) })
    setSelected(null)
  }
  const addSheep = () => {
    if (sheep.length >= MOST_SHEEP) return
    const spot = sheep.length % 3
    onChange({ sheep: [...sheep, { pose: (['side', 'leap', 'look'] as const)[spot], x: [230, 770, 500][spot], y: [640, 220, 700][spot], width: 300 }] })
    setSelected(sheep.length)
  }

  const sendOff = () => { if (cardRef.current) onSendOff(cardRef.current.getBoundingClientRect()) }

  const downloadCard = async () => {
    const card = cardRef.current
    if (!card || drawing) return
    setDrawing(true)
    try {
      const drawn = await drawCard(card)
      if (byTouch) {
        setPicture({ drawn, kept: onKeep() })
        return
      }
      const link = document.createElement('a')
      link.download = fileName
      link.href = drawn
      link.click()
      const kept = onKeep()
      if (!kept) {
        onNotice('이미지를 저장했어요. 이제 보내기만 하면 돼요.')
        return
      }
      onKept('이미지를 저장했어요. 카드 모음에도 넣어 뒀어요.', kept)
      sendOff()
    } catch {
      onNotice('이미지를 만들지 못했어요. 다시 시도해 주세요.')
    } finally {
      setDrawing(false)
    }
  }

  const shareCard = async () => {
    try {
      await navigator.clipboard.writeText(cardLink(design))
      onNotice(design.image ? '링크를 복사했어요. 사진은 빠지니, 사진까지 보내려면 이미지로 저장하세요.' : '링크를 복사했어요. 보고 싶은 사람에게 붙여넣으세요.')
    } catch {
      onNotice('링크를 복사하지 못했어요. 브라우저의 클립보드 권한을 확인해 주세요.')
    }
  }

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      onNotice('이미지 파일을 골라 주세요.')
      return
    }
    try {
      onChange({ image: await readPhoto(file) })
    } catch {
      onNotice('이미지를 불러오지 못했어요.')
    }
  }

  return (
    <main className="page editor-page">
      <div className="page-head">
        <h1 className="display">연하장 만들기</h1>
        <div className="page-actions">
          <button className="text-button" onClick={onReset}>처음부터</button>
          <div className="action-bar">
            <button className="button button-quiet" onClick={() => { if (onSave()) sendOff() }}>보관하기</button>
            <button className="button button-quiet" onClick={shareCard}>링크 복사</button>
            <button className="button" disabled={drawing} onClick={downloadCard}>{drawing ? '만드는 중…' : '이미지 저장'}</button>
          </div>
        </div>
      </div>

      <div className="editor">
        <section className="editor-scenes" aria-label="그림">
          <h2>그림</h2>
          <div className="scene-picker">
            {templates.map((template) => (
              <button key={template.id} className="card-button" aria-pressed={design.templateId === template.id} onClick={() => onPickScene(template)}>
                <Postcard design={withTemplate(defaultDesign, template)} />
                <span className="card-label">{template.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="editor-stage" aria-label="내 연하장">
          <div className="stage-tools">
            <div className="zoom">
              <button aria-label="축소" disabled={zoom <= 80} onClick={() => setZoom((current) => current - 10)}><Minus size={18} /></button>
              <span>{zoom}%</span>
              <button aria-label="확대" disabled={zoom >= 120} onClick={() => setZoom((current) => current + 10)}><Plus size={18} /></button>
            </div>
            <button className="text-button" onClick={() => setPreviewOpen(true)}>미리보기</button>
          </div>
          <div className="stage-card" style={{ transform: `scale(${zoom / 100})` }} onPointerDown={() => setSelected(null)}>
            <Postcard design={design} ref={cardRef} onWrite={onPhone ? onChange : undefined} herding={{ selected, onSelect: setSelected, onChange: changeSheep, onRemove: removeSheep }} />
          </div>
          {onPhone && <p className="write-hint">카드 속 글씨를 누르면 바로 쓸 수 있어요.</p>}
          <SheepTools
            lamb={sheep[current]}
            count={sheep.length}
            changed={design.sheep !== undefined}
            onChange={(changes) => { setSelected(current); changeSheep(current, changes) }}
            onAdd={addSheep}
            onRemove={() => removeSheep(current)}
            onRestore={() => { onChange({ sheep: undefined }); setSelected(null) }}
          />
        </section>

        <section className="editor-fields" aria-label="카드 내용">
          {!onPhone && (
            <>
              <label className="field"><span>제목</span><input value={design.title} maxLength={30} onChange={(event) => onChange({ title: event.target.value })} /></label>
              <label className="field"><span>메시지 <small>{design.message.length}/120</small></span><textarea rows={3} value={design.message} maxLength={120} onChange={(event) => onChange({ message: event.target.value })} /></label>
              <label className="field"><span>보내는 사람</span><input value={design.signature} maxLength={36} onChange={(event) => onChange({ signature: event.target.value })} /></label>
            </>
          )}

          <div className="field" role="group" aria-label="글꼴"><span>글꼴</span>
            <div className="field-row">
              <div className="segmented">{typeStyles.map((type) => <button key={type.id} className={`type-${type.id}`} style={{ fontFamily: type.family }} aria-pressed={design.font === type.id} onClick={() => onChange({ font: type.id })}>{type.name}</button>)}</div>
              <div className="segmented">
                <button aria-label="왼쪽 정렬" aria-pressed={design.align === 'left'} onClick={() => onChange({ align: 'left' })}><AlignLeft size={18} /></button>
                <button aria-label="가운데 정렬" aria-pressed={design.align === 'center'} onClick={() => onChange({ align: 'center' })}><AlignCenter size={18} /></button>
              </div>
            </div>
          </div>

          <div className="field" role="group" aria-label="하늘 장식"><span>하늘 장식</span>
            <div className="segmented">
              <button aria-pressed={!design.sky} onClick={() => onChange({ sky: undefined })}>없음</button>
              {skies.map(({ id, name }) => <button key={id} aria-pressed={design.sky === id} onClick={() => onChange({ sky: id })}>{name}</button>)}
            </div>
          </div>
          <div className="field" role="group" aria-label="종이 색"><span>종이 색</span>
            <div className="swatches">{papers.map((color) => <button key={color.value} style={{ backgroundColor: color.value }} aria-label={`종이 ${color.name}`} aria-pressed={design.paper === color.value} onClick={() => onChange({ paper: color.value })} />)}</div>
          </div>
          <div className="field" role="group" aria-label="글자 색"><span>글자 색</span>
            <div className="swatches">{inks.map((color) => <button key={color.value} style={{ backgroundColor: color.value }} aria-label={`글자 ${color.name}`} aria-pressed={design.accent === color.value} onClick={() => onChange({ accent: color.value })} />)}</div>
          </div>

          <div className="field" role="group" aria-label="사진"><span>사진</span>
            <div className="field-row field-row-start">
              <button className="text-button" onClick={() => uploadRef.current?.click()}>{design.image ? '사진 바꾸기' : '사진 넣기'}</button>
              {design.image && <button className="text-button" onClick={() => onChange({ image: undefined })}>사진 빼기</button>}
            </div>
            <input ref={uploadRef} type="file" accept="image/*" hidden onChange={handleUpload} />
          </div>
        </section>
      </div>

      {picture && <SavePicture picture={picture.drawn} link={cardLink(design)} hasPhoto={!!design.image} onClose={() => {
        setPicture(null)
        if (!picture.kept) return
        onKept('완성한 카드는 카드 모음에도 넣어 뒀어요.', picture.kept)
        sendOff()
      }} />}

      {previewOpen && (
        <dialog ref={dialogRef} className="preview" aria-label="카드 미리보기" onClose={() => setPreviewOpen(false)} onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
          <Postcard design={design} />
          <button className="preview-close" aria-label="미리보기 닫기" onClick={() => dialogRef.current?.close()}><X size={26} /></button>
        </dialog>
      )}
    </main>
  )
}
