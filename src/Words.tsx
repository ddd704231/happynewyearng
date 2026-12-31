import type { ReactNode } from 'react'

export type Writer = { label: string; value: string; limit: number; /** Enter finishes instead of starting a new line. */ single?: boolean; onChange: (value: string) => void }

/** Words on a card. With a writer they can be typed right where they stand. */
export function Words({ writer, children }: { writer?: Writer; children: ReactNode }) {
  if (!writer) return children
  const { label, value, limit, single, onChange } = writer
  return (
    <div className="words">
      {/* the words themselves keep the space open while they are being typed over */}
      {children}
      <textarea
        className="card-writer"
        aria-label={label}
        placeholder={label}
        rows={1}
        value={value}
        maxLength={limit}
        enterKeyHint={single ? 'done' : 'enter'}
        onChange={(event) => onChange(single ? event.target.value.replace(/\n/g, ' ') : event.target.value)}
        onKeyDown={(event) => {
          if (!single || event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          event.currentTarget.blur()
        }}
      />
    </div>
  )
}
