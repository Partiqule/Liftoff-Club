'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { LocationPrompt } from '@/components/location-prompt'
import { LookSky, type LookPreview } from '@/components/look-sky'
import { ISS_NORAD } from '@/lib/look-up'
import { useClub } from '@/components/club-provider'
import { watchingPlace } from '@/lib/places'
import {
  SKY_COPY,
  finderChrome,
  compassNeedsTap,
  readOrientation,
  type OrientationRead,
  type SkyElement,
  type SkyFix,
  type SkyKind,
} from '@/lib/sky-point'

type Mode = 'checking' | 'tap' | 'on' | 'denied' | 'unavailable'
type CompassSupport = 'server' | 'missing' | 'tap' | 'listen'

type Row = SkyFix & { name: string; kind: SkyKind }

function compassSupport(): CompassSupport {
  if (typeof window === 'undefined' || !window.DeviceOrientationEvent) return 'missing'
  const ask = (window.DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission
  const nav = navigator as Navigator & { userAgent?: string; platform?: string; maxTouchPoints?: number }
  return compassNeedsTap(ask, nav.userAgent || '', nav.platform || '', nav.maxTouchPoints || 0) ? 'tap' : 'listen'
}

export function SkyFinder({ initialCatalog = null }: { initialCatalog?: { objects: SkyElement[]; notice: string | null } | null }) {
  const { settings, hydrated } = useClub()
  const place = watchingPlace(settings.location)
  const [catalog, setCatalog] = useState<{ objects: SkyElement[]; notice: string | null } | null>(initialCatalog)
  const [catalogState, setCatalogState] = useState<'loading' | 'ready' | 'error'>(initialCatalog ? 'ready' : 'loading')
  const [fixes, setFixes] = useState<SkyFix[]>([])
  const support = useSyncExternalStore(subscribeCompass, compassSupport, () => 'server' as const)
  const lookPreview = useLookPreview()
  const [armed, setArmed] = useState(false)
  const [sensor, setSensor] = useState<'checking' | 'on' | 'denied' | 'unavailable'>('checking')
  const [reading, setReading] = useState<OrientationRead>({ heading: null, elevation: null, unreliable: false })
  const listenStop = useRef<(() => void) | null>(null)
  const mode: Mode =
    sensor === 'denied' || sensor === 'on' || sensor === 'unavailable'
      ? sensor
      : support === 'tap' && !armed
        ? 'tap'
        : support === 'missing'
          ? 'unavailable'
          : 'checking'

  useEffect(() => {
    if (initialCatalog && initialCatalog.objects.length > 0) return
    let cancel = false
    ;(async () => {
      try {
        const response = await fetch('/api/sky/finder', { signal: AbortSignal.timeout(20_000) })
        if (!response.ok) throw new Error('orbits')
        const body = (await response.json()) as { objects?: unknown; notice?: unknown }
        if (cancel) return
        setCatalog({
          objects: Array.isArray(body.objects) ? body.objects.filter(isElement) : [],
          notice: typeof body.notice === 'string' ? body.notice : null,
        })
        setCatalogState('ready')
      } catch {
        if (!cancel && !initialCatalog) setCatalogState('error')
      }
    })()
    return () => {
      cancel = true
    }
  }, [initialCatalog])

  useEffect(() => {
    if (!place || !catalog) return
    let cancel = false
    let current: SkyFix[] = []
    let surveyed = false
    const run = async (full: boolean) => {
      const mod = await import('@/lib/sky-propagate')
      if (cancel) return
      const when = new Date()
      const next = full || !surveyed ? await mod.surveySky(catalog.objects, place, when, 30) : mod.refreshFixes(catalog.objects, current, place, when)
      if (cancel) return
      surveyed = true
      current = next
      setFixes(next)
    }
    void run(true)
    const fast = window.setInterval(() => void run(false), 1500)
    const slow = window.setInterval(() => void run(true), 30_000)
    return () => {
      cancel = true
      window.clearInterval(fast)
      window.clearInterval(slow)
    }
  }, [place, catalog])

  useEffect(() => {
    if (support === 'listen') listenStop.current = startListening(setReading, setSensor)
    return () => {
      listenStop.current?.()
      listenStop.current = null
    }
  }, [support])

  async function enableCompass() {
    const ctor = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
    try {
      const result = await ctor.requestPermission?.()
      if (result && result !== 'granted') {
        setSensor('denied')
        return
      }
    } catch {
      setSensor('denied')
      return
    }
    setArmed(true)
    listenStop.current?.()
    listenStop.current = startListening(setReading, setSensor)
  }

  const rows = joinRows(fixes, catalog?.objects ?? [])
  const above = rows.filter((row) => row.above).sort((a, b) => Number(b.visible) - Number(a.visible) || b.elevation - a.elevation)
  const soon = rows.filter((row) => !row.above).sort((a, b) => (a.riseAt ?? 0) - (b.riseAt ?? 0))
  const heading = mode === 'on' && !reading.unreliable ? reading.heading : null
  const cameraEl = mode === 'on' ? reading.elevation : null
  const notice = catalogState === 'error' ? SKY_COPY.loadFailed : catalog?.notice
  const chrome = finderChrome({ hydrated, hasPlace: Boolean(place), catalogState })

  return (
    <section className="wrap page">
      <h1>{SKY_COPY.pageTitle}</h1>
      <p className="lede">{SKY_COPY.pageLede}</p>
      <p className="meta">
        {SKY_COPY.creditBefore} <a href="https://celestrak.org">{SKY_COPY.creditName}</a>.
      </p>
      {chrome.checking ? <p className="lede">{SKY_COPY.checking}</p> : null}
      {chrome.showNotice && notice ? (
        <p className="banner" role="status">
          {notice}
        </p>
      ) : null}
      {chrome.askTown ? (
        <>
          <p className="lede">{SKY_COPY.needTown}</p>
          <LocationPrompt />
        </>
      ) : null}
      {place && catalogState !== 'loading' ? (
        <>
          <LookSky
            preview={lookPreview}
            overhead={above.find((row) => row.noradId === ISS_NORAD) ?? above[0] ?? null}
            nextAt={soon[0]?.riseAt ?? null}
            timeZone={place.timezone}
            heading={heading}
            cameraElevation={cameraEl}
            ask={mode === 'tap' || mode === 'checking'}
            onStart={() => void enableCompass()}
          />
          {mode === 'denied' ? <p className="note">{SKY_COPY.compassDenied}</p> : null}
          {mode === 'unavailable' ? <p className="note">{SKY_COPY.noCompass}</p> : null}
        </>
      ) : null}
    </section>
  )
}

function useLookPreview(): LookPreview {
  return useSyncExternalStore(
    () => () => {},
    () => {
      if (process.env.NODE_ENV === 'production') return null
      const value = new URLSearchParams(window.location.search).get('look')
      if (value === 'prompt' || value === 'right' || value === 'left' || value === 'keep' || value === 'little' || value === 'up' || value === 'there' || value === 'none') {
        return value
      }
      return null
    },
    () => null,
  )
}

function joinRows(fixes: SkyFix[], objects: SkyElement[]): Row[] {
  const byId = new Map(objects.map((object) => [object.noradId, object]))
  return fixes.flatMap((fix) => {
    const object = byId.get(fix.noradId)
    if (!object) return []
    return [{ ...fix, name: object.name, kind: object.kind }]
  })
}

function isElement(value: unknown): value is SkyElement {
  if (!value || typeof value !== 'object') return false
  const row = value as Partial<SkyElement>
  return (
    typeof row.noradId === 'string' &&
    typeof row.name === 'string' &&
    (row.kind === 'station' || row.kind === 'hubble' || row.kind === 'bright' || row.kind === 'starlink') &&
    typeof row.line1 === 'string' &&
    row.line1.startsWith('1 ') &&
    typeof row.line2 === 'string' &&
    row.line2.startsWith('2 ')
  )
}

function subscribeCompass() {
  return () => {}
}

function startListening(
  setReading: (reading: OrientationRead) => void,
  setSensor: (sensor: 'on' | 'unavailable') => void,
): () => void {
  let sawHeading = false
  const latest: { current: OrientationRead | null } = { current: null }
  const onEvent = (event: DeviceOrientationEvent, absoluteEvent: boolean) => {
    const extra = event as DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number }
    const read = readOrientation(
      {
        alpha: event.alpha,
        beta: event.beta,
        gamma: event.gamma,
        absolute: event.absolute,
        webkitCompassHeading: typeof extra.webkitCompassHeading === 'number' ? extra.webkitCompassHeading : null,
        webkitCompassAccuracy: typeof extra.webkitCompassAccuracy === 'number' ? extra.webkitCompassAccuracy : null,
      },
      absoluteEvent,
    )
    latest.current = read
    if (read.heading != null && !sawHeading) {
      sawHeading = true
      setSensor('on')
    }
  }
  const onAbsolute = (event: Event) => onEvent(event as DeviceOrientationEvent, true)
  const onRelative = (event: Event) => onEvent(event as DeviceOrientationEvent, false)
  window.addEventListener('deviceorientationabsolute', onAbsolute)
  window.addEventListener('deviceorientation', onRelative)
  const flush = window.setInterval(() => {
    if (latest.current) setReading(latest.current)
  }, 200)
  const giveUp = window.setTimeout(() => {
    if (!sawHeading) setSensor('unavailable')
  }, 2500)
  return () => {
    window.removeEventListener('deviceorientationabsolute', onAbsolute)
    window.removeEventListener('deviceorientation', onRelative)
    window.clearInterval(flush)
    window.clearTimeout(giveUp)
  }
}
