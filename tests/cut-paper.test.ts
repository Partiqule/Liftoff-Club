import { describe, expect, it } from 'vitest'
import { CUT, contrast, paperNight } from '@/lib/cut-paper'
import { homePoster, homeTonight } from '@/lib/home-tonight'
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

  it('uses night after sunset or a dark station pass', () => {
    expect(paperNight({ sunElevation: 12, stationAfterDark: false })).toBe(false)
    expect(paperNight({ sunElevation: -1, stationAfterDark: false })).toBe(true)
    expect(paperNight({ sunElevation: 20, stationAfterDark: true })).toBe(true)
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
    expect(`${poster.title} ${poster.face}`).not.toMatch(/[—–-]/)
  })
})
