'use client'

import { useSyncExternalStore } from 'react'
import { useClub } from '@/components/club-provider'
import { alertTimeZone, deviceTimeZone, displayTimeZone } from '@/lib/pro/time'
import { formatWhen, textWhenReady } from '@/lib/time'

function subscribe() {
  return () => {}
}

export function useActiveZone(): string {
  const { settings } = useClub()
  const device = useDeviceZone()
  return displayTimeZone({
    townZone: settings.location?.timezone,
    deviceZone: device,
    mode: settings.zoneMode,
    chosenZone: settings.zone,
  })
}

export function useDeviceZone(): string {
  return useSyncExternalStore(subscribe, deviceTimeZone, () => 'UTC')
}

/** Saved town first. This device when no town is set. */
export function useAlertZone(): string {
  const { settings } = useClub()
  return alertTimeZone(settings.location?.timezone, useDeviceZone())
}

/** False during server render and hydration, true after the client zone can be read. */
export function useClientReady(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false)
}

/** Format a clock in the visitor zone, or the stable fallback until that zone is known. */
export function useZonedText() {
  const zone = useActiveZone()
  const ready = useClientReady()
  return (
    iso: string | null | undefined,
    format: (iso: string, timeZone: string) => string = (value, timeZone) => formatWhen(value, timeZone),
  ) => textWhenReady(iso, ready ? zone : null, ready, format)
}
