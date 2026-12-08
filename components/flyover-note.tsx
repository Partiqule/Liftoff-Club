'use client'

import { FLYOVER_COPY, type Flyover } from '@/lib/flyover'

export function FlyoverNote({ flyover, onSaw }: { flyover: Flyover | null; onSaw: () => void }) {
  if (!flyover) return null
  return (
    <section className="flyover wrap" aria-label="Space station">
      <p className="lede">{flyover.line}</p>
      {flyover.showButton ? (
        <button className="btn" type="button" onClick={onSaw}>
          {FLYOVER_COPY.button}
        </button>
      ) : null}
    </section>
  )
}
