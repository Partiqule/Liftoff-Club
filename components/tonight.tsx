'use client'

import Link from 'next/link'
import { useClub } from '@/components/club-provider'
import { useNow } from '@/components/use-now'
import { skyAt } from '@/lib/weather'
import { compass8 } from '@/lib/geo'
import { leadPass } from '@/lib/planner'
import { isVisibleTrain } from '@/lib/trains'
import { watchingPlace } from '@/lib/places'
import { zoneAbbrev } from '@/lib/pro/time'
import { formatClock } from '@/lib/time'
import { useZonedText } from '@/components/use-zone'
import { LocationPrompt } from '@/components/location-prompt'
import { skyHeroNote } from '@/lib/sky-point'

export function Tonight() {
  const { settings, passes, skyState, skyNotice, weather } = useClub()
  const now = useNow()
  const place = watchingPlace(settings.location)
  const zoned = useZonedText()
  const town = place?.label.split(',')[0]?.trim() || place?.label || ''
  const lead = skyState === 'ready' ? leadPass(passes, now) : null
  const judgement = lead ? skyAt(weather, lead.peak) : null
  const tone = judgement?.call === 'nogo' ? 'fade' : judgement?.call === 'go' ? 'strong' : 'mid'
  const direction = lead ? compass8(lead.riseAzimuth) : null
  const clock = lead ? zoned(lead.start, (iso, zone) => `${formatClock(iso, zone)} ${zoneAbbrev(zone)}`) : null
  const who = lead ? (lead.kind === 'iss' ? 'The station rises' : 'A dim Starlink crosses') : null

  const heroNote = skyHeroNote({ hasPlace: Boolean(place), hasLead: Boolean(who && direction && clock), skyState })
  return (
    <section className={`tonight wrap light-${tone}`} aria-busy={skyState === 'loading' || skyState === 'idle'}>
      {place ? <p className="kicker">{town}</p> : null}
      <h1>Tonight</h1>
      {place ? <p className="meta">Watching from {place.label}</p> : <LocationPrompt />}
      {who && direction && clock ? (
        <p className="lede">
          {who} {direction} at {clock}.
        </p>
      ) : null}
      {who && direction && clock ? (
        <>
          <p className="lede when-kid">
            {lead?.kind === 'iss'
              ? 'It looks like a bright star that glides and does not blink.'
              : 'Starlink is a faint dot. The station is the bright one.'}{' '}
            {judgement?.label}
          </p>
          <p className="lede when-adult">
            {lead?.gradeReason} Max elevation about {Math.round(lead?.maxElevation ?? 0)}°. {judgement?.reason}
          </p>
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
          <Link className="btn" href="/sky/finder">
            Point at the sky
          </Link>
        </div>
      ) : null}
    </section>
  )
}
