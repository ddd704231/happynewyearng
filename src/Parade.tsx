import { defaultDesign, templates, withTemplate } from './cards'
import type { Template } from './cards'
import { Postcard } from './Postcard'

/** The six cards drifting past without an end. The second set is a copy that closes the loop. */
export function Parade({ onPickScene }: { onPickScene: (template: Template) => void }) {
  return (
    <div className="parade">
      <div className="parade-track">
        {[false, true].map((copy) => (
          <div key={String(copy)} className="parade-set" aria-hidden={copy || undefined}>
            {templates.map((template) => (
              <button key={template.id} className="parade-card" tabIndex={copy ? -1 : undefined} aria-label={`${template.name}, ${template.title}. 이 그림으로 만들기`} onClick={() => onPickScene(template)}>
                <Postcard design={withTemplate(defaultDesign, template)} />
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
