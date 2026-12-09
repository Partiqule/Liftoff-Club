'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { CutPaperHero } from '@/components/cut-paper-hero'
import { LocationEditor } from '@/components/location-editor'
import { SightingScreen } from '@/components/sighting-screen'
import { VisibilityCard } from '@/components/visibility-card'
import { useClub } from '@/components/club-provider'
import { previewStation, townName } from '@/lib/flyover'
import { heroSubject, homeFace, homeTonight, type HeroSubject } from '@/lib/home-tonight'
import { HOME_COPY } from '@/lib/home-copy'
import type { HomeCard } from '@/lib/home-card'

type SightingPreview = 'coming' | 'during' | 'card' | 'none'

export function HomeLive({ launches }: { launches: HomeCard[] }) {
  const now = useHomeNow()
  const { settings, passes, skyState } = useClub()
  const preview = useDevSighting()
  const artOverride = useDevArt()
  const place = settings.location
  const staged = preview === 'coming' || preview === 'during' || preview === 'card' ? previewStation(preview === 'card' ? 'after' : preview) : null
  const answer = homeTonight({
    place,
    passes: staged ? staged.passes : preview === 'none' ? [] : passes,
    launches: preview === 'none' ? [] : launches,
    now: staged ? staged.now : now,
    ready: staged || preview === 'none' ? true : skyState === 'ready',
  })
  const flyover = answer.kind === 'station' ? answer.flyover : null
  const face = homeFace(answer)
  const [seeOpen, setSeeOpen] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  if (!dismissed && place && flyover && preview === 'card') {
    return (
      <SightingScreen
        town={townName(place.label)}
        iso={flyover.pass.start}
        timeZone={place.timezone}
        subject={heroSubject(answer)}
        onBack={() => setDismissed(true)}
      />
    )
  }

  return (
    <>
      <CutPaperHero subject={artOverride ?? heroSubject(answer)} />
      {answer.kind === 'need-town' ? (
        <section className="tonight-answer wrap">
          <h1 className="tonight-lead">{HOME_COPY.townAsk}</h1>
          <LocationEditor heading={false} mode="home" />
        </section>
      ) : (
        <section className="tonight-answer wrap" aria-label="Tonight">
          <p className="home-line">{face.line}</p>
          {face.button === 'sky' ? (
            <Link className="btn btn-fill" href="/sky">
              {HOME_COPY.upTonight}
            </Link>
          ) : (
            <button className="btn btn-fill" type="button" aria-expanded={seeOpen} aria-controls="from-here" onClick={() => setSeeOpen((value) => !value)}>
              {HOME_COPY.see}
            </button>
          )}
          {seeOpen && answer.kind === 'station' ? (
            <p className="note" id="from-here">
              {answer.flyover.look}
            </p>
          ) : null}
          {seeOpen && answer.kind === 'launch' ? (
            <div id="from-here">
              <VisibilityCard launch={{ ...answer.launch, windowEnd: null }} />
            </div>
          ) : null}
        </section>
      )}
    </>
  )
}

function useHomeNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

function useDevSighting(): SightingPreview | null {
  return useSyncExternalStore(
    () => () => {},
    readDevSighting,
    () => null,
  )
}

function useDevArt(): HeroSubject | null {
  return useSyncExternalStore(
    () => () => {},
    readDevArt,
    () => null,
  )
}

function readDevArt(): HeroSubject | null {
  if (process.env.NODE_ENV === 'production') return null
  const value = new URLSearchParams(window.location.search).get('art')
  if (value === 'rocket' || value === 'station' || value === 'stars') return value
  return null
}

function readDevSighting(): SightingPreview | null {
  if (process.env.NODE_ENV === 'production') return null
  const value = new URLSearchParams(window.location.search).get('sighting')
  if (value === 'coming' || value === 'during' || value === 'card' || value === 'none') return value
  return null
}
