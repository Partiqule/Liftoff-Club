'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { FlyoverNote } from '@/components/flyover-note'
import { NextLaunchCard } from '@/components/next-launch'
import { SightingScreen } from '@/components/sighting-screen'
import { useClub } from '@/components/club-provider'
import { homeFlyover, previewStation, townName } from '@/lib/flyover'
import type { HomeCard } from '@/lib/home-card'
import { pickHomeLaunch } from '@/lib/schedule'

type SightingPreview = 'coming' | 'during' | 'card'

export function HomeLive({ launches }: { launches: HomeCard[] }) {
  const now = useHomeNow()
  const next = pickHomeLaunch(launches, now)
  const { settings, passes, skyState } = useClub()
  const preview = useDevSighting()
  const place = settings.location
  const staged = preview ? previewStation(preview === 'card' ? 'after' : preview) : null
  const flyover = staged
    ? homeFlyover(place, staged.passes, staged.now, true)
    : homeFlyover(place, passes, now, skyState === 'ready')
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
      <FlyoverNote flyover={flyover} onSaw={() => setOpen(true)} />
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
  if (value === 'coming' || value === 'during' || value === 'card') return value
  return null
}
