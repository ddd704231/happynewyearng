import type { CSSProperties, Ref } from 'react'
import { defaultDesign, templates } from './cards'
import type { CardDesign } from './cards'
import { Flock } from './Flock'
import type { Herding } from './Flock'
import { Scene } from './Scene'
import { sheepOf } from './sheep'

const myeongjo = 'Eulyoo, "Nanum Myeongjo", serif'
const fonts: Record<string, string> = {
  serif: '"Gowun Batang", serif',
  rounded: '"Gowun Dodum", sans-serif',
  sans: '"Gothic A1", sans-serif',
  poster: myeongjo,
}

export function Postcard({ design, herding, ref }: { design: CardDesign; herding?: Herding; ref?: Ref<HTMLDivElement> }) {
  const template = templates.find((entry) => entry.id === design.templateId) ?? templates[0]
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
            <Flock sheep={sheepOf(design)} herding={herding} />
          </div>
        </div>
        <div className="postcard-copy">
          <p className="postcard-title">{design.title || defaultDesign.title}</p>
          <p className="postcard-message">{design.message}</p>
        </div>
        <div className="postcard-foot"><span>{design.signature}</span><span className="postcard-year">2027</span></div>
      </div>
    </div>
  )
}
