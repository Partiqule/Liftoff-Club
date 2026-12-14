'use client'

import { useEffect, useRef } from 'react'
import { useClub } from '@/components/club-provider'
import { readFollowedLaunchIds } from '@/lib/push/browser'
import { alertTimeZone, deviceTimeZone } from '@/lib/pro/time'
import type { Settings } from '@/lib/types'

let listening = false
let token: string | null = null
let latest: Settings | null = null

function isNative(): boolean {
  return Boolean(window.Capacitor?.isNativePlatform?.())
}

async function publish(device: string, settings: Settings) {
  await fetch('/api/push/apns', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: device,
      launchIds: readFollowedLaunchIds(),
      quietStart: settings.quietStart,
      quietEnd: settings.quietEnd,
      timezone: alertTimeZone(settings.location?.timezone, deviceTimeZone()),
      kidsMode: settings.kidsMode,
    }),
  }).catch(() => undefined)
}

async function listen(settings: Settings): Promise<void> {
  latest = settings
  const { PushNotifications } = await import('@capacitor/push-notifications')
  if (!listening) {
    listening = true
    await PushNotifications.addListener('registration', (event) => {
      token = event.value
      if (latest) void publish(event.value, latest)
    })
  }
  await PushNotifications.register()
}

export async function nativeAlertsGranted(): Promise<boolean> {
  if (!isNative()) return false
  try {
    const { PushNotifications } = await import('@capacitor/push-notifications')
    const current = await PushNotifications.checkPermissions()
    return current.receive === 'granted'
  } catch {
    return false
  }
}

/** The installed app asks the system for alerts, then registers the device. */
export async function askNativeAlerts(settings: Settings): Promise<boolean> {
  if (!isNative()) return false
  latest = settings
  const { PushNotifications } = await import('@capacitor/push-notifications')
  const current = await PushNotifications.checkPermissions().catch(() => null)
  const receive = current?.receive === 'granted' ? 'granted' : (await PushNotifications.requestPermissions()).receive
  if (receive !== 'granted') return false
  await listen(settings)
  return true
}

export function NativeBridge() {
  const { settings } = useClub()
  const settingsRef = useRef(settings)

  useEffect(() => {
    settingsRef.current = settings
    latest = settings
    if (token) void publish(token, settings)
  }, [settings])

  useEffect(() => {
    if (!isNative()) return
    let cancel = false
    void (async () => {
      const granted = await nativeAlertsGranted()
      if (cancel || !granted) return
      await listen(settingsRef.current)
    })()
    return () => {
      cancel = true
    }
  }, [])

  return null
}
