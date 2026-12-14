'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { askNativeAlerts, nativeAlertsGranted } from '@/components/native-bridge'
import { subscribeWebAlerts, usePushReady } from '@/components/phone-alerts'
import { useClub } from '@/components/club-provider'
import { useAlertZone } from '@/components/use-zone'
import { iosNeedsHomeScreen } from '@/lib/push/browser'
import {
  ALERT_ASK_BUTTON,
  ALERT_ASK_KEY,
  ALERT_ASK_LINE,
  ALERT_HOME_BUTTON,
  ALERT_HOME_LINE,
  ALERT_HOME_STEPS,
  ALERT_LATER,
  dismissAlertAsk,
  parseAlertAsk,
  shouldShowAlertSheet,
  type AlertAsk,
} from '@/lib/alert-ask'

type SheetMode = 'ask' | 'home'

function readAsk(): AlertAsk {
  try {
    return parseAlertAsk(window.localStorage.getItem(ALERT_ASK_KEY))
  } catch {
    return parseAlertAsk(null)
  }
}

function writeAsk(ask: AlertAsk) {
  try {
    window.localStorage.setItem(ALERT_ASK_KEY, JSON.stringify(ask))
  } catch {
    // A web view can refuse storage. The sheet still closes.
  }
}

function forcedMode(): SheetMode | null {
  const value = new URLSearchParams(window.location.search).get('sheet')
  if (value === 'ask' || value === 'home') return value
  return null
}

export function AlertSheet() {
  const { settings, updateSettings, enableNotifications, notifyPermission } = useClub()
  const timezone = useAlertZone()
  const pushReady = usePushReady()
  const pathname = usePathname()
  const [mode, setMode] = useState<SheetMode | null>(null)
  const [forced, setForced] = useState(false)

  useEffect(() => {
    const preview = forcedMode()
    if (preview) {
      setForced(true)
      setMode(preview)
      return
    }
    if (pathname === '/settings') {
      setMode(null)
      return
    }
    let cancel = false
    const timer = window.setTimeout(() => {
      void (async () => {
        const native = Boolean(window.Capacitor?.isNativePlatform?.())
        const nativeOn = native ? await nativeAlertsGranted() : false
        if (cancel) return
        const alertsOn = nativeOn || (settings.notifications.enabled && notifyPermission === 'granted')
        const home = !native && iosNeedsHomeScreen()
        const waiting = pushReady === 'unknown' && !native && !home
        const canAsk = native || home || (pushReady === 'on' && typeof Notification !== 'undefined')
        const show = canAsk && !waiting && shouldShowAlertSheet({ now: Date.now(), ask: readAsk(), alertsOn, visited: true })
        if (cancel) return
        setMode(show ? (home ? 'home' : 'ask') : null)
      })()
    }, 700)
    return () => {
      cancel = true
      window.clearTimeout(timer)
    }
  }, [notifyPermission, pathname, pushReady, settings.notifications.enabled])

  function dismiss() {
    if (!forced) writeAsk(dismissAlertAsk(readAsk(), Date.now()))
    setMode(null)
  }

  async function turnOn() {
    const native = Boolean(window.Capacitor?.isNativePlatform?.())
    if (native) {
      const ok = await askNativeAlerts(settings)
      if (ok) updateSettings({ ...settings, notifications: { ...settings.notifications, enabled: true } })
    } else {
      await enableNotifications()
      await subscribeWebAlerts({
        quietStart: settings.quietStart,
        quietEnd: settings.quietEnd,
        timezone,
        kidsMode: settings.kidsMode,
      })
    }
    dismiss()
  }

  if (!mode) return null
  const home = mode === 'home'
  const title = home ? ALERT_HOME_LINE : ALERT_ASK_LINE
  return (
    <div className="alert-sheet" role="dialog" aria-modal="true" aria-labelledby="alert-sheet-title">
      <h2 id="alert-sheet-title">{title}</h2>
      {home ? <p className="alert-sheet-steps">{ALERT_HOME_STEPS}</p> : null}
      <button className="btn btn-fill" type="button" onClick={() => (home ? dismiss() : void turnOn())}>
        {home ? ALERT_HOME_BUTTON : ALERT_ASK_BUTTON}
      </button>
      <button className="btn btn-quiet alert-sheet-later" type="button" onClick={dismiss}>
        {ALERT_LATER}
      </button>
    </div>
  )
}
