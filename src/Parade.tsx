import { defaultDesign, templates, withTemplate } from './cards'
import type { Template } from './cards'
import { Postcard } from './Postcard'

/** Three rounds make one set, so that a set is always wider than the screen. */
const ROUNDS = [0, 1, 2]

/** The cards drifting past without an end. The second set is a copy that closes the loop. */
export function Parade({ onPickScene }: { onPickScene: (template: Template) => void }) {
  return (
    <div className="parade">
      <div className="parade-track">
        {[false, true].map((copy) => (
          <div key={String(copy)} className="parade-set" aria-hidden={copy || undefined}>
            {ROUNDS.flatMap((round) => templates.map((template) => (
              <button key={`${round}-${template.id}`} className="parade-card" tabIndex={copy || round ? -1 : undefined} aria-hidden={round > 0 || undefined} aria-label={`${template.name}, ${template.title}. 이 그림으로 만들기`} onClick={() => onPickScene(template)}>
                <Postcard design={withTemplate(defaultDesign, template)} />
              </button>
            )))}
          </div>
        ))}
      </div>
    </div>
  )
}
