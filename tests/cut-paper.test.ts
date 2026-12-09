import { describe, expect, it } from 'vitest'
import { CUT, contrast, paperNight } from '@/lib/cut-paper'
import { HOME_COPY } from '@/lib/home-copy'
import { heroSubject, homeFace, homePoster, homeTonight } from '@/lib/home-tonight'
import { sampleStation } from '@/lib/flyover'
import type { Place } from '@/lib/types'

const DENVER: Place = {
  label: 'Centennial, Colorado',
  lat: 39.58,
  lon: -104.88,
  timezone: 'America/Denver',
  source: 'search',
}

describe('cut paper contrast and night', () => {
  it('keeps navy text on the action orange at WCAG AA', () => {
    expect(contrast(CUT.navy, CUT.action)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(CUT.navy, CUT.cream)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(CUT.cream, CUT.teal)).toBeGreaterThanOrEqual(4.5)
  })

  it('uses night after local sunset, not because of the picture', () => {
    expect(paperNight({ sunElevation: 12, stationAfterDark: false })).toBe(false)
    expect(paperNight({ sunElevation: -1, stationAfterDark: false })).toBe(true)
    expect(paperNight({ sunElevation: 20, stationAfterDark: true })).toBe(false)
  })

  it('posts tonight as a short line and a direction', () => {
    const now = Date.parse('2026-12-09T01:00:00Z')
    const answer = homeTonight({
      place: DENVER,
      passes: [sampleStation('2026-12-09T01:42:00Z', '2026-12-09T01:48:00Z')],
      launches: [],
      now,
      ready: true,
    })
    const poster = homePoster(answer)
    expect(poster.title).toBe('Tonight, 6:42 PM.')
    expect(poster.face).toBe('Face west.')
    expect(homeFace(answer)).toEqual({ line: 'Tonight, 6:42 PM. Face west.', button: 'see' })
    expect(`${poster.title} ${poster.face}`).not.toMatch(/[—–-]/)
    expect(heroSubject(answer)).toBe('station')
  })

  it('uses the rocket on a launch night and stars when nothing is up', () => {
    const now = Date.parse('2026-12-09T01:00:00Z')
    const launch = homeTonight({
      place: DENVER,
      passes: [],
      launches: [{
        id: 'electron',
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
      }],
      now,
      ready: true,
    })
    expect(heroSubject(launch)).toBe('rocket')
    expect(homeFace(launch).button).toBe('see')
    expect(homeFace(launch).line).toContain('Electron')
    expect(homeFace(launch).line).toContain('tonight')
    const later = sampleStation('2026-12-11T01:42:00Z', '2026-12-11T01:48:00Z')
    const none = homeTonight({ place: DENVER, passes: [later], launches: [], now, ready: true })
    expect(heroSubject(none)).toBe('stars')
    const poster = homePoster(none)
    expect(poster.title).toBe('No good pass tonight.')
    expect(poster.face).toMatch(/^Next one: .+ MST\.$/)
    expect(`${poster.title} ${poster.face}`).not.toMatch(/bright/)
    expect(homeFace(none)).toEqual({ line: HOME_COPY.invite, button: 'sky' })
    const sky = homePoster(homeTonight({ place: DENVER, passes: [later], launches: [], now, ready: true }))
    expect(sky.title).toBe(poster.title)
  })
})
