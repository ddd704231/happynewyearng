import type { CSSProperties, Ref } from 'react'
import { defaultDesign, templateOf } from './cards'
import type { CardDesign } from './cards'
import { Flock } from './Flock'
import type { Herding } from './Flock'
import { Scene, SkyCharm } from './Scene'
import { sheepOf } from './sheep'
import { Words } from './Words'

type Written = Partial<Pick<CardDesign, 'title' | 'message' | 'signature'>>

const myeongjo = 'Eulyoo, "Nanum Myeongjo", serif'
const fonts: Record<string, string> = {
  serif: '"Gowun Batang", serif',
  rounded: '"Gowun Dodum", sans-serif',
  sans: '"Gothic A1", sans-serif',
  poster: myeongjo,
}

export function Postcard({ design, herding, onWrite, ref }: { design: CardDesign; herding?: Herding; /** Lets the words be typed on the card itself. */ onWrite?: (words: Written) => void; ref?: Ref<HTMLDivElement> }) {
  const template = templateOf(design)
  const style = {
    '--paper': design.paper,
    '--card-ink': design.accent,
    '--card-font': fonts[design.font] ?? myeongjo,
    '--card-align': design.align,
  } as CSSProperties

  const headline = !(design.font in fonts) || design.font === 'poster'

  return (
    <div className={`postcard${headline ? ' postcard-headline' : ''}`} style={style} ref={ref}>
      <div className="postcard-inner">
        <div className="postcard-art">
          {design.image ? <img className="postcard-photo" src={design.image} alt="" /> : null}
          <div className="scene">
            {!design.image && <Scene name={template.style} />}
            {design.sky && <SkyCharm name={design.sky} />}
            <Flock sheep={sheepOf(design)} herding={herding} />
          </div>
        </div>
        <div className="postcard-copy">
          <Words writer={onWrite && { label: '제목', value: design.title, limit: 30, single: true, onChange: (title) => onWrite({ title }) }}>
            <p className="postcard-title">{design.title || defaultDesign.title}</p>
          </Words>
          <Words writer={onWrite && { label: '메시지', value: design.message, limit: 120, onChange: (message) => onWrite({ message }) }}>
            <p className="postcard-message">{design.message}{onWrite && (!design.message || design.message.endsWith('\n')) && '\u200b'}</p>
          </Words>
        </div>
        <div className="postcard-foot">
          <Words writer={onWrite && { label: '보내는 사람', value: design.signature, limit: 36, single: true, onChange: (signature) => onWrite({ signature }) }}>
            <span>{design.signature}{onWrite && !design.signature && '\u200b'}</span>
          </Words>
          <span className="postcard-year">2027</span>
        </div>
      </div>
    </div>
  )
}
