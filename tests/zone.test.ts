import { describe, expect, it } from 'vitest'
import { alertTimeZone, formatMountain, isTimeZone, zoneAbbrev, zoneGenericName, zoneStatusCopy } from '@/lib/pro/time'
import { sanitizeSettings } from '@/lib/settings'

describe('visitor time zone', () => {
  it('keeps Mountain Time when no zone is passed, and labels another zone', () => {
    expect(formatMountain('2026-11-13T22:47:36Z')).toMatch(/MST|MDT/)
    expect(formatMountain('2026-11-13T22:47:36Z', 'Europe/London')).toMatch(/GMT|BST/)
    expect(zoneAbbrev('America/Denver', new Date('2026-11-13T22:47:36Z'))).toMatch(/MST|MDT/)
    expect(isTimeZone('America/Denver')).toBe(true)
  })

  it('uses the saved town for alert times, then the device, and never invents Mountain Time', () => {
    const at = new Date('2026-11-16T20:00:00Z')
    expect(alertTimeZone('America/New_York', 'America/Denver')).toBe('America/New_York')
    expect(alertTimeZone(null, 'America/Los_Angeles')).toBe('America/Los_Angeles')
    expect(alertTimeZone('not-a-zone', 'Europe/London')).toBe('Europe/London')
    expect(alertTimeZone('', '')).toBe('UTC')
    expect(zoneGenericName('UTC', at)).toBe('UTC')
    expect(zoneGenericName('America/Denver', at)).toBe('Mountain Time')
    expect(zoneGenericName('America/New_York', at)).toBe('Eastern Time')
    expect(zoneGenericName('Pacific/Honolulu', at)).not.toMatch(/[—–-]/)
    expect(formatMountain('2026-11-16T20:00:00Z', alertTimeZone('America/New_York', 'America/Denver'))).toMatch(/3:00 PM EST/)
    expect(isTimeZone('Not/AZone')).toBe(false)
  })

  it('defaults to the device zone and can store a chosen zone', () => {
    expect(sanitizeSettings({}).zoneMode).toBe('auto')
    expect(sanitizeSettings({ zoneMode: 'chosen', zone: 'Asia/Tokyo' }).zone).toBe('Asia/Tokyo')
    expect(zoneStatusCopy('UTC', 'auto', false)).toBe('Times follow this device.')
  })
})
