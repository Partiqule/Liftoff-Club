import { describe, expect, it } from 'vitest'
import { dueAlerts } from '@/lib/alerts'
import { sampleStation } from '@/lib/flyover'
import { homeTonight, launchTonightLine } from '@/lib/home-tonight'
import type { HomeCard } from '@/lib/home-card'
import { daylightPass, leadPass, seeablePass } from '@/lib/planner'
import { displayTimeZone, formatLaunchWhen } from '@/lib/pro/time'
import { parseSubscribe } from '@/lib/push/record'
import { defaultSettings } from '@/lib/settings'
import { tonightVoices } from '@/lib/tonight-voice'
import { judgeSky } from '@/lib/weather'
import type { Place, SkyPass } from '@/lib/types'

const DENVER: Place = {
  label: 'Centennial, Colorado',
  lat: 39.58,
  lon: -104.88,
  timezone: 'America/Denver',
  source: 'search',
}

function pass(overrides: Partial<SkyPass> & Pick<SkyPass, 'start' | 'sunElevationAtPeak' | 'grade'>): SkyPass {
  return {
    id: overrides.start,
    name: 'ISS',
    kind: 'iss',
    noradId: '25544',
    peak: overrides.start,
    end: overrides.end ?? overrides.start,
    riseAzimuth: 270,
    peakAzimuth: 180,
    setAzimuth: 90,
    maxElevation: 40,
    durationSec: 360,
    illuminatedAtPeak: true,
    setsInShadow: false,
    gradeLabel: 'Should show',
    gradeReason: 'Bright enough for a backyard, if the clouds cooperate.',
    ...overrides,
  }
}

const NEARBY: HomeCard = {
  id: 'near',
  name: 'Electron | Local',
  provider: { name: 'A launch provider' },
  rocketName: 'Electron',
  missionName: 'Local',
  missionType: null,
  orbitName: null,
  orbitAbbrev: null,
  padName: 'Nearby pad',
  padLocation: 'Centennial',
  padLat: 39.58,
  padLon: -104.88,
  net: '2026-12-09T02:00:00Z',
  precision: 'Second',
  statusName: 'Go for Launch',
  statusAbbrev: 'Go',
  featured: false,
}

describe('daylight passes stay off Tonight', () => {
  const now = Date.parse('2026-12-09T01:00:00Z')
  const daylight = pass({ start: '2026-12-09T01:42:00Z', sunElevationAtPeak: 12, grade: 'poor', gradeLabel: 'Daylight', gradeReason: 'The sky is too bright. Daylight hides satellites.' })
  const dark = pass({ start: '2026-12-09T03:00:00Z', sunElevationAtPeak: -18, grade: 'good' })

  it('drops a daylight pass and keeps a dark one', () => {
    expect(daylightPass(daylight)).toBe(true)
    expect(seeablePass(daylight)).toBe(false)
    expect(leadPass([daylight], now)).toBeNull()
    expect(leadPass([daylight, dark], now)?.start).toBe(dark.start)
  })

  it('says the same bright sky warning in kids mode and grown up mode', () => {
    const clear = judgeSky({ cloud: 0, precip: 0, code: 0 })
    expect(clear.label).toContain("it's a go")
    const voices = tonightVoices({ pass: leadPass([daylight], now), brightSkipped: true, direction: null, clock: null, sky: clear })
    expect(voices.kid).toBe('No good pass tonight. The sky is too bright.')
    expect(voices.adult).toBe(voices.kid)
    expect(voices.kid).not.toContain("it's a go")
    const shown = tonightVoices({
      pass: dark,
      brightSkipped: false,
      direction: 'west',
      clock: '8:00 PM MST',
      sky: clear,
    })
    expect(shown.kid).toContain("it's a go")
    expect(shown.adult).toContain("it's a go")
    expect(shown.kid).not.toContain('Daylight')
    expect(shown.adult).not.toContain('Daylight')
    for (const text of [voices.kid, voices.adult, shown.kid, shown.adult]) {
      expect(text.toLowerCase()).not.toContain('walk')
      expect(text).not.toMatch(/[—–-]/)
    }
  })
})

describe('alerts while kids mode stays on', () => {
  it('still sends the flyover and does not pause the phone', () => {
    const settings = {
      ...defaultSettings,
      kidsMode: true,
      location: DENVER,
      notifications: { ...defaultSettings.notifications, enabled: true, includeSky: true, leadMinutes: 60 as const },
    }
    const due = dueAlerts({
      now: Date.parse('2026-12-09T01:12:00Z'),
      settings,
      briefs: [],
      passes: [sampleStation('2026-12-09T01:42:00Z', '2026-12-09T01:48:00Z')],
      already: new Set(),
    })
    expect(due).toHaveLength(1)
    expect(due[0]?.title).toContain('flies over')
    const parsed = parseSubscribe(
      {
        subscription: { endpoint: 'https://push.example/1', keys: { p256dh: 'key', auth: 'auth' } },
        launchIds: ['flight'],
        kidsMode: true,
      },
      true,
    )
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.value.paused).toBe(false)
  })
})

describe('town zone times', () => {
  it('uses the saved town instead of UTC', () => {
    const zone = displayTimeZone({ townZone: 'America/Denver', deviceZone: 'UTC', mode: 'auto', chosenZone: 'UTC' })
    expect(zone).toBe('America/Denver')
    const text = formatLaunchWhen('2026-12-09T23:25:00Z', 'Second', 'Go for Launch', zone)
    expect(text).toMatch(/4:25/)
    expect(text).toMatch(/MST/)
    expect(text).not.toMatch(/\bUTC\b/)
    const device = displayTimeZone({ townZone: null, deviceZone: 'America/Chicago', mode: 'auto' })
    expect(device).toBe('America/Chicago')
    const chosen = displayTimeZone({ townZone: 'America/Denver', deviceZone: 'UTC', mode: 'chosen', chosenZone: 'America/New_York' })
    expect(chosen).toBe('America/New_York')
  })

  it('leads home with tonight, not the worldwide launch', () => {
    const now = Date.parse('2026-12-09T01:00:00Z')
    const dark = pass({ start: '2026-12-09T01:42:00Z', end: '2026-12-09T01:48:00Z', sunElevationAtPeak: -18, grade: 'good' })
    const station = homeTonight({ place: DENVER, passes: [dark], launches: [NEARBY], now, ready: true })
    expect(station.kind).toBe('station')
    if (station.kind === 'station') {
      expect(station.line).toContain('6:42')
      expect(station.line).not.toMatch(/\bUTC\b/)
    }
    const launchOnly = homeTonight({ place: DENVER, passes: [], launches: [NEARBY], now, ready: true })
    expect(launchOnly.kind).toBe('launch')
    if (launchOnly.kind === 'launch') {
      expect(launchOnly.line).toContain('Electron')
      expect(launchOnly.line).toContain('tonight')
      expect(launchOnly.line).not.toMatch(/[—–-]/)
      expect(launchOnly.line.toLowerCase()).not.toContain('walk')
    }
    expect(launchTonightLine(NEARBY, DENVER)).toContain('Look')
    const none = homeTonight({
      place: DENVER,
      passes: [pass({ start: '2026-12-09T01:42:00Z', sunElevationAtPeak: 20, grade: 'poor' })],
      launches: [],
      now,
      ready: true,
    })
    expect(none).toEqual({ kind: 'none', line: 'No good pass this week.', next: null, bright: true })
    expect(homeTonight({ place: null, passes: [], launches: [], now, ready: true }).kind).toBe('need-town')
  })
})
