'use client'

import Link from 'next/link'
import { useClub } from '@/components/club-provider'
import { useNow } from '@/components/use-now'
import { watchingPlace } from '@/lib/places'
import { LocationPrompt } from '@/components/location-prompt'
import { skyHeroNote } from '@/lib/sky-point'
import { homePoster, homeTonight } from '@/lib/home-tonight'
import type { HomeCard } from '@/lib/home-card'
import { useSyncExternalStore } from 'react'

export function Tonight({ launches = [] }: { launches?: HomeCard[] }) {
  const { settings, passes, skyState } = useClub()
  const now = useNow()
  const place = watchingPlace(settings.location)
  const preview = useDevTonight()
  const town = place?.label.split(',')[0]?.trim() || place?.label || ''
  const ready = preview ? true : skyState === 'ready'
  const answer = place ? homeTonight({ place, passes: preview === 'bright' ? [] : passes, launches, now, ready }) : null
  const poster = answer && answer.kind !== 'checking' && answer.kind !== 'need-town' ? homePoster(answer) : null
  const heroNote = skyHeroNote({
    hasPlace: Boolean(place),
    hasLead: answer?.kind === 'station' || answer?.kind === 'launch',
    skyState: preview ? 'ready' : skyState,
  })
  const line = poster ? [poster.title, poster.face].filter(Boolean).join(' ') : ''
  const bright = answer?.kind === 'none' && answer.bright
  return (
    <section className="tonight wrap" aria-busy={!preview && (skyState === 'loading' || skyState === 'idle')}>
      {place ? <p className="kicker">{town}</p> : null}
      <h1>Tonight</h1>
      {place ? <p className="meta">Watching from {place.label}</p> : <LocationPrompt />}
      {heroNote === 'error' ? (
        <p className="lede">{"The sky list didn't load. Try again in a minute."}</p>
      ) : heroNote === 'settling' ? (
        <p className="lede">Checking the sky.</p>
      ) : line ? (
        <>
          <p className={answer?.kind === 'none' ? 'none-line' : 'lede'}>{poster?.title}</p>
          {poster?.face ? <p className={answer?.kind === 'none' ? 'none-next' : 'lede'}>{poster.face}</p> : null}
          {bright ? <p className="note">The sky is too bright.</p> : null}
        </>
      ) : null}
      {place ? (
        <div className="hero-actions">
          <Link className="btn btn-fill" href="/sky/finder">
            Point at the sky
          </Link>
        </div>
      ) : null}
    </section>
  )
}

function useDevTonight(): 'bright' | null {
  return useSyncExternalStore(
    () => () => {},
    () => {
      if (process.env.NODE_ENV === 'production') return null
      return new URLSearchParams(window.location.search).get('tonight') === 'bright' ? 'bright' : null
    },
    () => null,
  )
}
