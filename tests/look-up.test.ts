import { describe, expect, it } from 'vitest'
import { contrast } from '@/lib/cut-paper'
import { compassCue, countryAt, foundLine, globeIds, globeLine, nothingUpLine, plainSatName } from '@/lib/look-up'
import { firstAboveHorizon } from '@/lib/predict'
import { ISS_FALLBACK } from '@/lib/tle-select'

describe('globe line', () => {
  it('names a country and a real pass time in the town zone', () => {
    expect(countryAt(-15, -47)).toBe('Brazil')
    expect(countryAt(39.58, -104.88)).toBe('the United States')
    expect(countryAt(0, -30)).toBe('the ocean')
    const line = globeLine({
      country: 'Brazil',
      nextAt: Date.parse('2026-12-11T01:42:00Z'),
      timeZone: 'America/Denver',
      others: 5,
    })
    expect(line).toBe('The space station is over Brazil. It\'s over us Thursday at 6:42 PM. 5 more satellites pass over you in the next two days.')
    expect(line.toLowerCase()).not.toContain('walk')
    expect(line).not.toMatch(/[—–-]/)
    expect(line).not.toMatch(/\d+\.\d+/)
  })

  it('does not invent a pass time', () => {
    expect(globeLine({ country: 'the ocean', nextAt: null, timeZone: 'America/Denver', others: 0 })).toBe(
      'The space station is over the ocean.',
    )
  })

  it('keeps the station and only the satellites that pass', () => {
    expect(globeIds([{ noradId: '25544' }, { noradId: '9' }, { noradId: '10' }], ['10'])).toEqual(['25544', '10'])
  })
})

describe('look up compass', () => {
  it('uses one instruction for each aim', () => {
    expect(compassCue({ heading: 0, azimuth: 40, cameraElevation: 40, targetElevation: 40 }).phrase).toBe('Turn right')
    expect(compassCue({ heading: 40, azimuth: 0, cameraElevation: 40, targetElevation: 40 }).phrase).toBe('Turn left')
    expect(compassCue({ heading: 0, azimuth: 200, cameraElevation: 40, targetElevation: 40 }).phrase).toBe('Keep turning')
    expect(compassCue({ heading: 10, azimuth: 12, cameraElevation: 10, targetElevation: 30 }).phrase).toBe('Now look up a little')
    expect(compassCue({ heading: 10, azimuth: 12, cameraElevation: 0, targetElevation: 50 }).phrase).toBe('Look up now!')
    expect(compassCue({ heading: 10, azimuth: 12, cameraElevation: 40, targetElevation: 42 }).found).toBe(true)
    expect(nothingUpLine(Date.parse('2026-12-11T01:42:00Z'), 'America/Denver')).toBe(
      'Nothing up right now. Next: Thursday at 6:42 PM.',
    )
    expect(plainSatName('ISS (ZARYA)', 'station')).toBe('Space station')
    expect(plainSatName('STARLINK-1234', 'starlink')).toBe('Satellite train')
    expect(foundLine('ISS (ZARYA)', 'station')).toEqual({
      title: 'There it is! The space station!',
      note: 'Astronauts live up there right now.',
    })
    expect(foundLine('NOAA 20', 'bright')).toEqual({
      title: 'There it is! A weather satellite!',
      note: 'It watches the clouds.',
    })
    expect(foundLine('GXIBA 1', 'bright').title).toBe('There it is! GXIBA 1!')
    expect(foundLine('STARLINK-1234', 'starlink').title).toBe('There it is! A satellite train!')
    expect(foundLine('STARLINK-1234', 'starlink').title.toLowerCase()).not.toContain('starlink')
    expect(contrast('#173f4f', '#edd5b2')).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#173f4f', '#e2cba8')).toBeGreaterThanOrEqual(4.5)
  })

  it('refuses a pass from a blank orbit', () => {
    const start = new Date('2026-12-09T00:00:00Z')
    expect(firstAboveHorizon('nope', 'nope', { lat: 39.58, lon: -104.88 }, start, new Date(start.getTime() + 3600_000))).toBeNull()
  })

  it('finds a station rise from the current public element', () => {
    const start = new Date('2026-12-09T02:00:00Z')
    const rise = firstAboveHorizon(
      '1 25544U 98067A   26342.55151329  .00008727  00000+0  16183-3 0  9993',
      '2 25544  51.6297 157.1520 0007323 108.1896 251.9890 15.49790121598781',
      { lat: 39.58, lon: -104.88 },
      start,
      new Date(start.getTime() + 48 * 3600_000),
    )
    expect(typeof rise).toBe('number')
  })

  it('finds a real station rise over Centennial from the saved orbit', () => {
    const start = new Date('2026-12-09T01:00:00Z')
    const rise = firstAboveHorizon(ISS_FALLBACK.line1, ISS_FALLBACK.line2, { lat: 39.58, lon: -104.88 }, start, new Date(start.getTime() + 48 * 3600_000))
    expect(rise).not.toBeNull()
  })
})
