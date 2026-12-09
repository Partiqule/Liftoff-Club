'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { CutPaperHero } from '@/components/cut-paper-hero'
import { LocationEditor } from '@/components/location-editor'
import { NextLaunchCard } from '@/components/next-launch'
import { usePaperNight } from '@/components/paper-tone'
import { SightingScreen } from '@/components/sighting-screen'
import { useClub } from '@/components/club-provider'
import { previewStation, townName } from '@/lib/flyover'
import { homePoster, homeTonight } from '@/lib/home-tonight'
import { HOME_COPY } from '@/lib/home-copy'
import type { HomeCard } from '@/lib/home-card'
import { pickHomeLaunch } from '@/lib/schedule'

type SightingPreview = 'coming' | 'during' | 'card' | 'none'

export function HomeLive({ launches }: { launches: HomeCard[] }) {
  const now = useHomeNow()
  const next = pickHomeLaunch(launches, now)
  const { settings, passes, skyState } = useClub()
  const preview = useDevSighting()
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
  const night = usePaperNight()
  const poster = homePoster(answer)
  const [open, setOpen] = useState(false)
  const [seeOpen, setSeeOpen] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  if (!dismissed && place && flyover && (open || preview === 'card')) {
    return (
      <SightingScreen
        town={townName(place.label)}
        iso={flyover.pass.start}
        timeZone={place.timezone}
        onBack={() => {
          setOpen(false)
          setDismissed(true)
        }}
      />
    )
  }

  return (
    <>
      <CutPaperHero night={night} />
      {answer.kind === 'need-town' ? (
        <section className="tonight-answer wrap">
          <h1 className="tonight-lead">{HOME_COPY.townAsk}</h1>
          <LocationEditor heading={false} mode="home" />
        </section>
      ) : (
        <section className="tonight-answer wrap" aria-label="Tonight">
          <h1 className="tonight-lead">{poster.title}</h1>
          {poster.face ? <p className="face-line">{poster.face}</p> : null}
          <button className="btn btn-fill" type="button" aria-expanded={seeOpen} aria-controls="from-here" onClick={() => setSeeOpen((value) => !value)}>
            {HOME_COPY.see}
          </button>
          {flyover?.showButton ? (
            <button className="btn btn-quiet" type="button" onClick={() => setOpen(true)}>
              {HOME_COPY.saw}
            </button>
          ) : null}
        </section>
      )}
      <NextLaunchCard launch={next} open={seeOpen} />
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

function readDevSighting(): SightingPreview | null {
  if (process.env.NODE_ENV === 'production') return null
  const value = new URLSearchParams(window.location.search).get('sighting')
  if (value === 'coming' || value === 'during' || value === 'card' || value === 'none') return value
  return null
}
