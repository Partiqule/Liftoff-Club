'use client'

import { useEffect, useRef, useState } from 'react'
import { FLYOVER_COPY, childFirstName, plainClock, plainDate, sightingSpec, townName } from '@/lib/flyover'
import { heroArt } from '@/lib/hero-art'
import type { HeroSubject } from '@/lib/home-tonight'
import { paintSighting, readCardFonts, type CardPaint } from '@/lib/sighting-card'
import { browserShareHost, shareSightingImage, sightingFileName, type ShareResult } from '@/lib/sighting-share'

export function SightingScreen({
  town,
  iso,
  timeZone,
  subject = 'station',
  onBack,
}: {
  town: string
  iso: string
  timeZone: string
  subject?: HeroSubject
  onBack: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [rawName, setRawName] = useState('')
  const [ready, setReady] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const name = childFirstName(rawName)
  const art = heroArt(subject)
  const place = townName(town)
  const under = [plainDate(iso, timeZone), plainClock(iso, timeZone), place].filter(Boolean).join(', ')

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
      const paint = () => {
        paintSighting(context as unknown as CardPaint, spec, readCardFonts())
        if (cancel) return
        setReady(true)
      }
      const photo = new Image()
      photo.onload = () => {
        if (cancel) return
        paintSighting(context as unknown as CardPaint, spec, readCardFonts())
        context.save()
        context.beginPath()
        context.arc(540, 470, 300, 0, Math.PI * 2)
        context.clip()
        const side = 700
        context.drawImage(photo, 540 - side / 2, 180, side, side * (photo.height / Math.max(1, photo.width)))
        context.restore()
        context.fillStyle = '#f3e9d2'
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.font = '400 46px Luckiest Guy, sans-serif'
        context.fillText(name ? `${name} saw the space station` : 'We saw the space station', 540, 700)
        setReady(true)
      }
      photo.onerror = paint
      photo.src = art.src
    })
    return () => {
      cancel = true
    }
  }, [town, iso, timeZone, name, art.src])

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
      <figure className="patch-frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="patch-photo" src={art.src} alt="" />
        {name ? (
          <span className="station-mark" aria-hidden="true">
            <i />
          </span>
        ) : null}
        <figcaption className="patch-name">
          {name ? <span className="patch-who">{name}</span> : null}
          <span className="patch-did">{name ? 'saw the space station' : 'We saw the space station'}</span>
        </figcaption>
      </figure>
      <p className="patch-line">{under}</p>
      <canvas ref={canvasRef} className="sr-only" aria-label={FLYOVER_COPY.unnamed} />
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
