'use client'

import Link from 'next/link'
import { useClub } from '@/components/club-provider'
import { useNow } from '@/components/use-now'
import { skyAt } from '@/lib/weather'
import { compass8 } from '@/lib/geo'
import { daylightPass, leadPass } from '@/lib/planner'
import { isVisibleTrain } from '@/lib/trains'
import { watchingPlace } from '@/lib/places'
import { zoneAbbrev } from '@/lib/pro/time'
import { formatClock } from '@/lib/time'
import { useZonedText } from '@/components/use-zone'
import { LocationPrompt } from '@/components/location-prompt'
import { skyHeroNote } from '@/lib/sky-point'
import { tonightVoices } from '@/lib/tonight-voice'
import { useSyncExternalStore } from 'react'

export function Tonight() {
  const { settings, passes, skyState, skyNotice, weather } = useClub()
  const now = useNow()
  const place = watchingPlace(settings.location)
  const zoned = useZonedText()
  const preview = useDevTonight()
  const town = place?.label.split(',')[0]?.trim() || place?.label || ''
  const ready = preview ? true : skyState === 'ready'
  const lead = ready && preview !== 'bright' ? leadPass(passes, now) : null
  const judgement = lead ? skyAt(weather, lead.peak) : null
  const tone = judgement?.call === 'nogo' ? 'fade' : judgement?.call === 'go' ? 'strong' : 'mid'
  const direction = lead ? compass8(lead.riseAzimuth) : null
  const clock = lead ? zoned(lead.start, (iso, zone) => `${formatClock(iso, zone)} ${zoneAbbrev(zone)}`) : null
  const voices = preview === 'bright' || ready
    ? tonightVoices({
        pass: preview === 'bright' ? null : lead,
        brightSkipped: preview === 'bright' || passes.some(daylightPass),
        direction,
        clock,
        sky: judgement,
      })
    : null
  const heroNote = skyHeroNote({ hasPlace: Boolean(place), hasLead: Boolean(lead), skyState: preview ? 'ready' : skyState })
  return (
    <section className={`tonight wrap light-${tone}`} aria-busy={!preview && (skyState === 'loading' || skyState === 'idle')}>
      {place ? <p className="kicker">{town}</p> : null}
      <h1>Tonight</h1>
      {place ? <p className="meta">Watching from {place.label}</p> : <LocationPrompt />}
      {voices ? (
        <>
          <p className="lede when-kid">{voices.kid}</p>
          <p className="lede when-adult">{voices.adult}</p>
        </>
      ) : heroNote === 'error' ? (
        <p className="lede">{"The sky list didn't load. Try again in a minute."}</p>
      ) : heroNote === 'settling' ? (
        <p className="lede">Checking the sky.</p>
      ) : null}
      {passes.some(isVisibleTrain) ? (
        <p className="note">
          A line of new Starlink satellites may be visible tonight.
        </p>
      ) : null}
      {skyNotice ? <p className="note">{skyNotice}</p> : null}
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
