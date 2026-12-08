'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { LocationEditor } from '@/components/location-editor'
import { NextLaunchCard } from '@/components/next-launch'
import { SightingScreen } from '@/components/sighting-screen'
import { useClub } from '@/components/club-provider'
import { previewStation, townName } from '@/lib/flyover'
import { homeTonight } from '@/lib/home-tonight'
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
  const [open, setOpen] = useState(false)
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
      {answer.kind === 'need-town' ? (
        <section className="tonight-answer wrap">
          <p className="kicker">{HOME_COPY.townKicker}</p>
          <h1 className="tonight-lead">{HOME_COPY.townAsk}</h1>
          <LocationEditor heading={false} mode="home" />
        </section>
      ) : (
        <section className="tonight-answer wrap" aria-label="Tonight">
          <p className="kicker">{HOME_COPY.tonight}</p>
          <h1 className="tonight-lead">{answer.kind === 'checking' ? HOME_COPY.checking : answer.line}</h1>
          {flyover?.showButton ? (
            <button className="btn btn-fill" type="button" onClick={() => setOpen(true)}>
              {HOME_COPY.saw}
            </button>
          ) : null}
        </section>
      )}
      <NextLaunchCard launch={next} />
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
