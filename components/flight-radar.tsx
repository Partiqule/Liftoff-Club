'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { useClub } from '@/components/club-provider'
import { useActiveZone } from '@/components/use-zone'
import { homeLegendShowsSatellite } from '@/lib/globe-share'
import {
  EARTH_STILL,
  RADAR_COPY,
  capRadarObjects,
  elementsFromTleBundle,
  launchPhase,
  observerDot,
  pathCaption,
  type RadarFix,
  type RadarLaunch,
  type RadarTarget,
} from '@/lib/radar'
import { countryAt, globeIds, globeLine, ISS_NORAD, passClock, plainSatName } from '@/lib/look-up'
import { watchingPlace } from '@/lib/places'
import type { SkyElement } from '@/lib/sky-point'

const RadarScene = dynamic(() => import('@/components/radar-scene').then((mod) => mod.RadarScene), { ssr: false })

function subscribeReduced(onChange: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function FlightRadar({ launch }: { launch: RadarLaunch | null }) {
  const { settings } = useClub()
  const zone = useActiveZone()
  const place = observerDot(watchingPlace(settings.location))
  const [now, setNow] = useState(() => Date.now())
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, () => false)
  const [objects, setObjects] = useState<SkyElement[]>([])
  const [note, setNote] = useState<string>(RADAR_COPY.loading)
  const [live, setLive] = useState(false)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<RadarTarget | null>(null)
  const [picked, setPicked] = useState<RadarFix | null>(null)
  const [shown, setShown] = useState<SkyElement[]>([])
  const [passes, setPasses] = useState<Record<string, number>>({})
  const [line, setLine] = useState('Checking what passes over you.')

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    ;(async () => {
      try {
        const response = await fetch('/api/sky/finder', { signal: controller.signal })
        if (!response.ok) throw new Error('finder')
        const catalog = (await response.json()) as { objects?: SkyElement[] }
        let list = Array.isArray(catalog.objects) ? catalog.objects : []
        if (list.length === 0) {
          const tleResponse = await fetch('/api/sky/tles', { signal: controller.signal })
          if (tleResponse.ok) {
            const bundle = (await tleResponse.json()) as Parameters<typeof elementsFromTleBundle>[0]
            list = elementsFromTleBundle(bundle)
          }
        }
        if (controller.signal.aborted) return
        const capped = capRadarObjects(list)
        setObjects(capped)
        setNote(capped.length === 0 ? RADAR_COPY.empty : '')
      } catch (error) {
        if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) return
        setNote(RADAR_COPY.loadError)
      }
    })()
    return () => controller.abort()
  }, [])

  const onFix = useCallback((fix: RadarFix | null) => {
    setPicked((current) => {
      if (!fix) return current ? null : current
      if (
        current &&
        current.noradId === fix.noradId &&
        Math.abs(current.altKm - fix.altKm) < 0.05 &&
        Math.abs(current.speedKms - fix.speedKms) < 0.005
      ) {
        return current
      }
      return fix
    })
  }, [])

  useEffect(() => {
    const station = objects.find((object) => object.noradId === ISS_NORAD) ?? null
    if (objects.length === 0) return
    if (!place) {
      setShown(station ? [station] : [])
      setLine('Set your town to see what passes over you.')
      return
    }
    let cancel = false
    setShown(station ? [station] : [])
    ;(async () => {
      const { firstAboveHorizon } = await import('@/lib/predict')
      const { prepareBodies, fixesAt } = await import('@/lib/radar-propagate')
      const start = new Date()
      const end = new Date(start.getTime() + 48 * 60 * 60 * 1000)
      const found: Record<string, number> = {}
      const pool = capRadarObjects(objects)
      if (station && !pool.some((object) => object.noradId === station.noradId)) pool.unshift(station)
      const issRise = station ? firstAboveHorizon(station.line1, station.line2, place, start, end) : null
      if (issRise != null) found[ISS_NORAD] = issRise
      const fix = fixesAt(prepareBodies(station ? [station] : []), start)[0]
      const country = fix ? countryAt(fix.lat, fix.lon) : 'the ocean'
      if (!cancel) {
        setShown(station ? [station] : [])
        setPasses({ ...found })
        setLine(globeLine({ country, nextAt: issRise, timeZone: zone, others: 0 }))
      }
      for (const object of pool) {
        if (cancel) return
        if (object.noradId === ISS_NORAD) continue
        const rise = firstAboveHorizon(object.line1, object.line2, place, start, end, 600_000)
        if (rise != null) found[object.noradId] = rise
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
      if (cancel) return
      const ids = new Set(globeIds(objects, Object.keys(found)))
      const roster = objects.filter((object) => ids.has(object.noradId))
      setShown(roster)
      setPasses({ ...found })
      setLine(
        globeLine({
          country,
          nextAt: found[ISS_NORAD] ?? null,
          timeZone: zone,
          others: roster.filter((object) => object.noradId !== ISS_NORAD).length,
        }),
      )
    })()
    return () => {
      cancel = true
    }
  }, [objects, place, zone])

  const choose = (target: RadarTarget | null) => {
    setSelected(target)
    if (target?.type !== 'sat') setPicked(null)
  }

  const phase = launch ? launchPhase(launch, now) : 'flown'
  const caption = launch ? pathCaption(launch, phase) : null
  const showLaunch = Boolean(launch && phase !== 'flown')

  return (
    <section className="radar-hero wrap" aria-label={RADAR_COPY.kicker}>
      <p className="kicker">{RADAR_COPY.kicker}</p>
      <div className={live && !failed ? 'radar-stage is-live' : 'radar-stage'}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="radar-still" src={EARTH_STILL} alt={RADAR_COPY.stillAlt} fetchPriority="high" decoding="async" />
        {failed ? null : (
          <RadarScene
            objects={shown}
            place={place}
            launch={showLaunch ? launch : null}
            timeZone={zone}
            reduced={reduced}
            selected={selected}
            onSelect={choose}
            onFix={onFix}
            onLive={() => setLive(true)}
            onFallback={() => setFailed(true)}
            legend={null}
          />
        )}
      </div>
      {failed ? <p className="note">{RADAR_COPY.fallback}</p> : null}
      {live || failed ? null : <p className="note">{RADAR_COPY.drawing}</p>}
      {note ? <p className="note">{note}</p> : null}
      <p className="home-line">{line}</p>
      {selected?.type === 'you' ? (
        <div className="radar-card" aria-live="polite">
          <p className="kicker">{RADAR_COPY.legendYou}</p>
          <p className="radar-name">{settings.location?.label || RADAR_COPY.legendYou}</p>
          <p className="meta">{RADAR_COPY.youNote}</p>
          <button className="btn btn-quiet" type="button" onClick={() => choose(null)}>
            {RADAR_COPY.close}
          </button>
        </div>
      ) : selected?.type === 'pad' || selected?.type === 'path' ? (
        <div className="radar-card" aria-live="polite">
          <p className="kicker">{selected.type === 'pad' ? RADAR_COPY.padLabel : RADAR_COPY.next}</p>
          <p className="radar-name">{launch?.name}</p>
          <p className="meta">
            {launch?.padName}. {caption}.
          </p>
          <button className="btn btn-quiet" type="button" onClick={() => choose(null)}>
            {RADAR_COPY.close}
          </button>
        </div>
      ) : picked ? (
        <div className="radar-card" aria-live="polite">
          <p className="radar-name">{plainSatName(picked.name, picked.kind)}</p>
          <p className="meta">
            {passes[picked.noradId] ? `Next: ${passClock(passes[picked.noradId], zone)}.` : 'Over you now.'}
          </p>
          <button className="btn btn-quiet" type="button" onClick={() => choose(null)}>
            {RADAR_COPY.close}
          </button>
        </div>
      ) : null}
      <ul className="sr-only">
        {shown.filter((object) => homeLegendShowsSatellite(null, object.kind)).map((object) => (
          <li key={object.noradId}>
            <button type="button" onClick={() => choose({ type: 'sat', id: object.noradId })}>
              {object.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

