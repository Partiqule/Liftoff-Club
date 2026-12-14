import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  ALERT_ASK_AGAIN_MS,
  ALERT_ASK_BUTTON,
  ALERT_ASK_LINE,
  ALERT_HOME_BUTTON,
  ALERT_HOME_LINE,
  ALERT_HOME_STEPS,
  ALERT_LATER,
  ALERTS_ON,
  dismissAlertAsk,
  parseAlertAsk,
  shouldShowAlertSheet,
} from '@/lib/alert-ask'
import { contrast } from '@/lib/cut-paper'
import { launchesIntro } from '@/lib/launches-intro'

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
}

describe('launch list intro', () => {
  it('uses the count on the page', () => {
    expect(launchesIntro(100)).toBe('The next 100 launches, soonest first.')
    expect(launchesIntro(1)).toBe('The next launch, soonest first.')
    expect(launchesIntro(0)).toBe('Launches coming up.')
  })

  it('keeps developer talk off the launches page', () => {
    const page = read('app/launches/page.tsx')
    const board = read('lib/launches.ts')
    expect(page).toContain('launchesIntro(ahead.length)')
    expect(page).not.toContain('SourceNote')
    expect(page).not.toContain('stopped early')
    expect(page).not.toContain('this copy')
    expect(page).not.toContain('Every launch coming up')
    expect(board).not.toContain('stopped early')
    expect(board).not.toContain('public list names')
    expect(board).not.toContain('live feed is resting')
    expect(launchesIntro(100).toLowerCase()).not.toContain('walk')
    expect(launchesIntro(100)).not.toMatch(/[—–-]/)
  })
})

describe('alert sheet timing', () => {
  const now = Date.parse('2026-12-14T18:00:00Z')

  it('shows after a visit while alerts are off', () => {
    expect(shouldShowAlertSheet({ now, ask: { dismissedAt: null, repeats: 0 }, alertsOn: false, visited: true })).toBe(true)
    expect(shouldShowAlertSheet({ now, ask: { dismissedAt: null, repeats: 0 }, alertsOn: false, visited: false })).toBe(false)
    expect(shouldShowAlertSheet({ now, ask: { dismissedAt: null, repeats: 0 }, alertsOn: true, visited: true })).toBe(false)
  })

  it('waits a week, then asks once more', () => {
    const first = dismissAlertAsk({ dismissedAt: null, repeats: 0 }, now)
    expect(first).toEqual({ dismissedAt: now, repeats: 0 })
    expect(shouldShowAlertSheet({ now: now + ALERT_ASK_AGAIN_MS - 1, ask: first, alertsOn: false, visited: true })).toBe(false)
    expect(shouldShowAlertSheet({ now: now + ALERT_ASK_AGAIN_MS, ask: first, alertsOn: false, visited: true })).toBe(true)
    const second = dismissAlertAsk(first, now + ALERT_ASK_AGAIN_MS)
    expect(second.repeats).toBe(1)
    expect(shouldShowAlertSheet({ now: now + ALERT_ASK_AGAIN_MS * 3, ask: second, alertsOn: false, visited: true })).toBe(false)
  })

  it('ignores a broken saved note', () => {
    expect(parseAlertAsk(null)).toEqual({ dismissedAt: null, repeats: 0 })
    expect(parseAlertAsk('nope')).toEqual({ dismissedAt: null, repeats: 0 })
    expect(parseAlertAsk(JSON.stringify({ dismissedAt: now, repeats: 4 }))).toEqual({ dismissedAt: now, repeats: 1 })
  })
})

describe('alert sheet copy', () => {
  it('keeps one plain line and a button for each phone', () => {
    const lines = [ALERT_ASK_LINE, ALERT_ASK_BUTTON, ALERT_HOME_LINE, ALERT_HOME_STEPS, ALERT_HOME_BUTTON, ALERT_LATER, ALERTS_ON]
    expect(ALERT_ASK_LINE).toBe('Want a heads up before liftoff?')
    expect(ALERT_ASK_BUTTON).toBe('Turn on alerts')
    expect(ALERT_HOME_LINE).toBe('Add Liftoff Club to your home screen to get alerts')
    expect(ALERT_HOME_BUTTON).toBe('Got it')
    expect(ALERTS_ON).toBe('Alerts are on')
    for (const line of lines) {
      expect(line.toLowerCase()).not.toContain('walk')
      expect(line).not.toMatch(/[—–-]/)
      expect(line).not.toMatch(/spacex|nasa|blue origin/i)
    }
    const sheet = read('components/alert-sheet.tsx')
    const settings = read('components/settings-panel.tsx')
    const phone = read('components/phone-alerts.tsx')
    const bridge = read('components/native-bridge.tsx')
    const css = read('app/globals.css')
    expect(sheet).toContain('askNativeAlerts')
    expect(sheet).toContain('enableNotifications')
    expect(bridge).toContain('requestPermissions')
    expect(bridge).toContain('checkPermissions')
    const mount = bridge.slice(bridge.indexOf('export function NativeBridge'))
    expect(mount).not.toContain('requestPermissions')
    expect(settings).toContain('ALERT_ASK_BUTTON')
    expect(settings).toContain('ALERTS_ON')
    expect(phone).not.toContain('Checking whether this copy can send phone alerts')
    expect(phone).not.toContain('does not have phone alerts')
    expect(css).toContain('.alert-sheet')
    expect(css).not.toMatch(/\.alert-sheet \{[^}]*border:/)
    expect(css).not.toMatch(/\.alert-sheet \{[^}]*box-shadow:/)
    expect(css).not.toMatch(/\.alert-sheet \{[^}]*outline:/)
    expect(contrast('#173f4f', '#f3e9d2')).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#173f4f', '#e7d3ae')).toBeGreaterThanOrEqual(4.5)
  })
})
