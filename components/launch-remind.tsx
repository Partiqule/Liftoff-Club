'use client'

import { useSyncExternalStore } from 'react'
import { useClub } from '@/components/club-provider'
import { useAlertZone } from '@/components/use-zone'
import { readFollowedLaunchIds, writeFollowedLaunchIds } from '@/lib/push/browser'

const NO_LAUNCHES: string[] = []
import { syncPhoneAlerts, usePushReady } from '@/components/phone-alerts'

function subscribe(listener: () => void) {
  window.addEventListener('liftoff-push', listener)
  return () => window.removeEventListener('liftoff-push', listener)
}

export function LaunchRemind({ launchId }: { launchId: string }) {
  const { settings } = useClub()
  const zone = useAlertZone()
  const pushReady = usePushReady()
  const followed = useSyncExternalStore(subscribe, readFollowedLaunchIds, () => NO_LAUNCHES)
  const on = followed.includes(launchId)
  if (pushReady !== 'on') return null
  if (settings.kidsMode) {
    return <p className="meta">Phone alerts are off in kids mode.</p>
  }
  return (
    <p>
      <button
        className="btn btn-quiet"
        type="button"
        aria-pressed={on}
        onClick={() => {
          const next = on ? followed.filter((id) => id !== launchId) : [...followed, launchId]
          writeFollowedLaunchIds(next)
          void syncPhoneAlerts({
            kidsMode: false,
            quietStart: settings.quietStart,
            quietEnd: settings.quietEnd,
            timezone: zone,
          })
        }}
      >
        {on ? 'Reminder on' : 'Remind me'}
      </button>
    </p>
  )
}
