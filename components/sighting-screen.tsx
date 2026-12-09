'use client'

import { useEffect, useRef, useState } from 'react'
import { FLYOVER_COPY, childFirstName, sightingSpec } from '@/lib/flyover'
import { paintSighting, readCardFonts, type CardPaint } from '@/lib/sighting-card'
import { browserShareHost, shareSightingImage, sightingFileName, type ShareResult } from '@/lib/sighting-share'

export function SightingScreen({
  town,
  iso,
  timeZone,
  onBack,
}: {
  town: string
  iso: string
  timeZone: string
  onBack: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [rawName, setRawName] = useState('')
  const [ready, setReady] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const name = childFirstName(rawName)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancel = false
    const spec = sightingSpec({ town, iso, timeZone, firstName: name })
    setReady(false)
    void document.fonts.ready.then(() => {
      if (cancel) return
      const context = canvas.getContext('2d')
      if (!context) return
      paintSighting(context as unknown as CardPaint, spec, readCardFonts())
      setReady(true)
    })
    return () => {
      cancel = true
    }
  }, [town, iso, timeZone, name])

  async function onShare() {
    const file = fileFromCanvas(canvasRef.current)
    if (!file) return
    setNote(null)
    const result: ShareResult = await shareSightingImage(file, browserShareHost())
    if (result === 'saved') setNote(FLYOVER_COPY.shareMissed)
  }

  function onSave() {
    const file = fileFromCanvas(canvasRef.current)
    if (!file) return
    browserShareHost().download(file)
    setNote(FLYOVER_COPY.saved)
  }

  return (
    <section className="sighting wrap">
      <button className="btn btn-quiet" type="button" onClick={onBack}>
        {FLYOVER_COPY.back}
      </button>
      <h1>{FLYOVER_COPY.screenTitle}</h1>
      <label className="sighting-name">
        <span>{FLYOVER_COPY.nameLabel}</span>
        <input
          className="field"
          value={rawName}
          maxLength={24}
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          autoCorrect="off"
          enterKeyHint="done"
          aria-label={FLYOVER_COPY.nameLabel}
          onChange={(event) => setRawName(event.target.value)}
        />
      </label>
      <canvas ref={canvasRef} className="sighting-preview" aria-label={FLYOVER_COPY.unnamed} />
      <p className="family-line">{name ? `The ${name} family saw it!` : 'We saw it!'}</p>
      <div className="sighting-actions">
        <button className="btn btn-fill" type="button" disabled={!ready} onClick={onSave}>
          {FLYOVER_COPY.save}
        </button>
        <button className="btn btn-quiet" type="button" disabled={!ready} onClick={() => void onShare()}>
          {FLYOVER_COPY.share}
        </button>
      </div>
      {note ? <p className="meta sighting-note">{note}</p> : null}
    </section>
  )
}

function fileFromCanvas(canvas: HTMLCanvasElement | null): File | null {
  if (!canvas) return null
  const url = canvas.toDataURL('image/png')
  const blob = dataUrlToBlob(url)
  if (!blob) return null
  return new File([blob], sightingFileName(), { type: 'image/png' })
}

function dataUrlToBlob(url: string): Blob | null {
  const match = /^data:([^;,]+);base64,(.*)$/.exec(url)
  if (!match) return null
  const bytes = atob(match[2])
  const buffer = new Uint8Array(bytes.length)
  for (let index = 0; index < bytes.length; index += 1) buffer[index] = bytes.charCodeAt(index)
  return new Blob([buffer], { type: match[1] })
}
