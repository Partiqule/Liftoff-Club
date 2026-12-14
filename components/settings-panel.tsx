'use client'

import { useEffect, useState } from 'react'
import { LocationEditor } from '@/components/location-editor'
import { PhoneAlerts, subscribeWebAlerts } from '@/components/phone-alerts'
import { askNativeAlerts, nativeAlertsGranted } from '@/components/native-bridge'
import { useClub } from '@/components/club-provider'
import { useAlertZone } from '@/components/use-zone'
import { ALERTS_ON, ALERT_ASK_BUTTON } from '@/lib/alert-ask'
import { defaultSettings } from '@/lib/settings'

export function SettingsPanel() {
  const { settings, updateSettings, notifyPermission, enableNotifications } = useClub()
  const timezone = useAlertZone()
  const notes = settings.notifications
  const [nativeOn, setNativeOn] = useState(false)

  useEffect(() => {
    void nativeAlertsGranted().then(setNativeOn)
  }, [])

  const alertsOn = nativeOn || (notes.enabled && notifyPermission === 'granted')

  async function turnOn() {
    if (window.Capacitor?.isNativePlatform?.()) {
      const ok = await askNativeAlerts(settings)
      if (!ok) return
      setNativeOn(true)
      updateSettings({ ...settings, notifications: { ...settings.notifications, enabled: true } })
      return
    }
    await enableNotifications()
    await subscribeWebAlerts({
      quietStart: settings.quietStart,
      quietEnd: settings.quietEnd,
      timezone,
      kidsMode: settings.kidsMode,
    })
  }

  return (
    <div className="house">
      <LocationEditor />

      <section>
        <h2>Kids mode</h2>
        <p className="lede">Plain words for kids, including the prediction questions. Turn it off for more detail.</p>
        <button
          className="switch"
          type="button"
          role="switch"
          aria-checked={settings.kidsMode}
          onClick={() => updateSettings({ ...settings, kidsMode: !settings.kidsMode })}
        >
          <span className="switch-ui" data-on={settings.kidsMode ? 'true' : 'false'} />
          <span className="switch-label">{settings.kidsMode ? 'Kids mode on' : 'Kids mode off'}</span>
        </button>
      </section>

      <section>
        <h2>Night red</h2>
        <p className="lede">Red light that saves your night vision.</p>
        <button
          className="switch"
          type="button"
          role="switch"
          aria-checked={settings.nightRed}
          onClick={() => updateSettings({ ...settings, nightRed: !settings.nightRed })}
        >
          <span className="switch-ui" data-on={settings.nightRed ? 'true' : 'false'} />
          <span className="switch-label">{settings.nightRed ? 'Night red on' : 'Night red off'}</span>
        </button>
      </section>

      <section>
        <h2>Quiet hours for alerts</h2>
        <p className="lede">No alerts between these hours.</p>
        <div className="quiet-fields">
          <label>
            From
            <input
              type="time"
              value={settings.quietStart}
              onChange={(event) => updateSettings({ ...settings, quietStart: event.target.value || defaultSettings.quietStart })}
            />
          </label>
          <label>
            Until
            <input
              type="time"
              value={settings.quietEnd}
              onChange={(event) => updateSettings({ ...settings, quietEnd: event.target.value || defaultSettings.quietEnd })}
            />
          </label>
        </div>
      </section>

      <section>
        <h2>Launch alerts</h2>
        {alertsOn ? (
          <p className="lede alert-status">{ALERTS_ON}</p>
        ) : (
          <button className="btn btn-fill" type="button" onClick={() => void turnOn()}>
            {ALERT_ASK_BUTTON}
          </button>
        )}
        <div className="choice" style={{ marginTop: '0.8rem' }} role="group" aria-label="How early">
          {([30, 60, 180] as const).map((minutes) => (
            <button
              key={minutes}
              className="btn btn-quiet"
              type="button"
              aria-pressed={notes.leadMinutes === minutes}
              onClick={() => updateSettings({ ...settings, notifications: { ...notes, leadMinutes: minutes } })}
            >
              {minutes} min before
            </button>
          ))}
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={notes.visibleOnly}
            onChange={(event) => updateSettings({ ...settings, notifications: { ...notes, visibleOnly: event.target.checked } })}
          />
          <span>Only if we might see it from the saved town</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={notes.includeSky}
            onChange={(event) => updateSettings({ ...settings, notifications: { ...notes, includeSky: event.target.checked } })}
          />
          <span>Include space station and satellite trains</span>
        </label>
      </section>

      <PhoneAlerts />
    </div>
  )
}
