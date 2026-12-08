'use client'

import { useClub } from '@/components/club-provider'
import { watchingPlace } from '@/lib/places'
import { compass8, heightPhrase } from '@/lib/geo'
import { bestPasses, planForPass } from '@/lib/planner'
import { useZonedText } from '@/components/use-zone'
import { formatClock } from '@/lib/time'
import { zoneAbbrev } from '@/lib/pro/time'
import { skyAt } from '@/lib/weather'
import { isVisibleTrain } from '@/lib/trains'

export function SkyBoard() {
  const { settings, passes, skyState, skyNotice, weather } = useClub()
  const place = watchingPlace(settings.location)

  if (!place || skyState === 'error') return null

  const waiting = skyState === 'loading' || skyState === 'idle'
  const iss = bestPasses(passes, 'iss', 8)
  const starlink = bestPasses(passes, 'starlink', 6)
  const trains = passes.filter(isVisibleTrain).slice(0, 4)
  return (
    <section className="wrap page">
      <p className="lede">Give your eyes a minute in the dark.</p>
      {skyNotice ? <p className="banner">{skyNotice}</p> : null}
      <h2>Space station</h2>
      {!place ? null : waiting ? <SkySkeleton /> : <PassList passes={iss} place={place.label} weather={weather} empty="No station pass in the next day or so." />}
      <h2 id="trains">New Starlink satellites</h2>
      {!place ? null : waiting ? <SkySkeleton /> : <PassList passes={trains} place={place.label} weather={weather} empty="No new Starlink line tonight." />}
      <h2>Starlink</h2>
      {!place ? null : waiting ? (
        <SkySkeleton />
      ) : (
        <PassList passes={starlink} place={place.label} weather={weather} empty="No Starlink pass worth watching tonight." />
      )}
    </section>
  )
}

function SkySkeleton() {
  return (
    <div className="sky-skeleton" aria-busy="true" aria-label="Passes are on the way">
      <span className="bone" />
      <span className="bone" />
      <span className="bone bone-short" />
    </div>
  )
}

function PassList({
  passes,
  place,
  weather,
  empty,
}: {
  passes: ReturnType<typeof bestPasses>
  place: string
  weather: ReturnType<typeof useClub>['weather']
  empty: string
}) {
  const zoned = useZonedText()
  if (passes.length === 0) return <p className="note">{empty}</p>
  return (
    <ul className="pass-list">
      {passes.map((pass) => {
        const clock = zoned(pass.start, (iso, zone) => `${formatClock(iso, zone)} ${zoneAbbrev(zone)}`)
        const plan = planForPass(pass, place, clock)
        const judgement = skyAt(weather, pass.peak)
        const tone = judgement.call === 'nogo' || pass.grade === 'poor' ? 'fade' : pass.grade === 'great' || pass.grade === 'good' ? 'strong' : 'mid'
        return (
          <li className={`pass light-${tone}`} key={pass.id}>
            <div>
              <div className="pass-time">{clock}</div>
              <div className="meta">{Math.round(pass.durationSec / 60)} min</div>
            </div>
            <div>
              <strong>{pass.name}</strong>
              <div className="meta">
                Face {compass8(pass.riseAzimuth)}. Highest {heightPhrase(pass.maxElevation)}, toward {compass8(pass.peakAzimuth)}.
              </div>
              <details>
                <summary>Plan our night</summary>
                <div className="plan">
                  <div>
                    <strong>When to go out</strong>
                    {plan.when}
                  </div>
                  <div>
                    <strong>Where to look</strong>
                    {plan.where}
                  </div>
                  <div>
                    <strong>What to bring</strong>
                    {plan.bring.join(' ')}
                  </div>
                  <p className="when-kid">{plan.kid}</p>
                  <p className="when-adult">{plan.adult}</p>
                </div>
              </details>
            </div>
            <div>
              <span>{pass.gradeLabel}</span>
              <div className="meta">{judgement.label}</div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
