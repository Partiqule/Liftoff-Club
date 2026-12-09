'use client'

import { compassCue, foundLine, nothingUpLine, passClock, type CompassPhrase } from '@/lib/look-up'

export type LookPreview = 'prompt' | 'right' | 'left' | 'keep' | 'little' | 'up' | 'there' | 'none' | null

const PREVIEW: Record<Exclude<LookPreview, null>, { phrase: CompassPhrase; arrow: number; found: boolean }> = {
  prompt: { phrase: 'Turn right', arrow: 0, found: false },
  right: { phrase: 'Turn right', arrow: 90, found: false },
  left: { phrase: 'Turn left', arrow: -90, found: false },
  keep: { phrase: 'Keep turning', arrow: 120, found: false },
  little: { phrase: 'Now look up a little', arrow: 0, found: false },
  up: { phrase: 'Look up now!', arrow: 0, found: false },
  there: { phrase: 'There it is!', arrow: 0, found: true },
  none: { phrase: 'There it is!', arrow: 0, found: false },
}

export function LookSky({
  preview,
  overhead,
  nextAt,
  timeZone,
  heading,
  cameraElevation,
  ask,
  onStart,
}: {
  preview: LookPreview
  overhead: { name: string; kind: string; azimuth: number; elevation: number } | null
  nextAt: number | null
  timeZone: string
  heading: number | null
  cameraElevation: number | null
  ask: boolean
  onStart: () => void
}) {
  if (preview === 'none' || (!preview && !overhead)) {
    return <p className="home-line">{nothingUpLine(nextAt, timeZone)}</p>
  }
  if (preview === 'prompt' || (!preview && ask)) {
    return (
      <div className="look-ask">
        <p className="home-line">Hold your phone up like a window to the sky.</p>
        <button className="btn btn-fill" type="button" onClick={onStart}>
          Look up
        </button>
      </div>
    )
  }
  const cue = preview
    ? PREVIEW[preview]
    : compassCue({
        heading,
        azimuth: overhead?.azimuth ?? 0,
        cameraElevation,
        targetElevation: overhead?.elevation ?? 50,
      })
  if (cue.found) {
    const named = preview === 'there' || !overhead ? foundLine('ISS', 'station') : foundLine(overhead.name, overhead.kind)
    return (
      <div className="look-found">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/heroes/night-station-1170.webp" alt="" />
        <p className="look-title">{named.title}</p>
        {named.note ? <p className="look-note">{named.note}</p> : null}
      </div>
    )
  }
  return (
    <div className="look-aim">
      <div className="look-arrow" style={{ transform: `rotate(${cue.arrow}deg)` }} aria-hidden="true" />
      <p className="look-phrase">{cue.phrase}</p>
    </div>
  )
}
