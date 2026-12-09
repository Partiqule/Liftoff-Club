'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useClub } from '@/components/club-provider'
import { tonightStation } from '@/lib/flyover'
import { paperNight } from '@/lib/cut-paper'
import { sunPosition } from '@/lib/solar'

export function usePaperNight(): boolean {
  const { settings, passes } = useClub()
  const override = useDevPaper()
  const now = usePaperClock()
  const place = settings.location
  if (override === 'night') return true
  if (override === 'day') return false
  if (!place || now === 0) return false
  const sun = sunPosition(place.lat, place.lon, new Date(now))
  const station = tonightStation(passes, now, place.timezone)
  return paperNight({ sunElevation: sun.elevation, stationAfterDark: Boolean(station) })
}

function usePaperClock(): number {
  const [now, setNow] = useState(0)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

export function PaperTone() {
  const night = usePaperNight()
  useEffect(() => {
    document.documentElement.dataset.paper = night ? 'night' : 'day'
  }, [night])
  return null
}

function useDevPaper(): 'day' | 'night' | null {
  return useSyncExternalStore(
    () => () => {},
    () => {
      if (process.env.NODE_ENV === 'production') return null
      const value = new URLSearchParams(window.location.search).get('paper')
      return value === 'day' || value === 'night' ? value : null
    },
    () => null,
  )
}
