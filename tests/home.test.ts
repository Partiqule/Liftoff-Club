import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HOME_COPY, missionTitle, placeLine, rocketTitle } from '@/lib/home-copy'

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
}

describe('simple home', () => {
  it('keeps the new sentences free of dashes and the banned word', () => {
    for (const text of Object.values(HOME_COPY)) {
      expect(text.toLowerCase()).not.toContain('walk')
      expect(text).not.toMatch(/[—–-]/)
    }
    expect(HOME_COPY.see).toBe('Can we see it from here?')
    expect(Object.values(HOME_COPY).join(' ')).not.toContain('Not a promise')
  })

  it('names the rocket, the mission, and the place from the listing', () => {
    const launch = {
      rocketName: 'Falcon 9',
      name: 'Falcon 9 | Starlink Group',
      missionName: 'Starlink Group',
      padName: 'SLC-40',
      padLocation: 'Cape Canaveral, FL, USA',
    }
    expect(rocketTitle(launch)).toBe('Falcon 9')
    expect(missionTitle(launch)).toBe('Starlink Group')
    expect(placeLine(launch)).toBe('Cape Canaveral, USA')
    expect(
      placeLine({
        padName: 'Launch Area 91 (SLS-1 / 921)',
        padLocation: "Jiuquan Satellite Launch Center, People's Republic of China",
      }),
    ).toBe('Jiuquan, China')
    expect(missionTitle({ rocketName: 'Falcon 9', name: 'Falcon 9', missionName: null })).toBeNull()
    expect(missionTitle({ rocketName: 'Long March 4B', name: 'Long March 4B | Unknown payload', missionName: 'Unknown payload' })).toBeNull()
    expect(placeLine({ padName: '', padLocation: null })).toBe(HOME_COPY.placeMissing)
  })

  it('keeps one action on home and the launch list on its tab', () => {
    const page = read('app/page.tsx')
    const home = read('components/home-live.tsx')
    const sky = read('app/sky/page.tsx')
    const launches = read('app/launches/page.tsx')
    const copy = read('lib/sky-point.ts')
    expect(page).toContain('toHomeCard')
    expect(page).not.toContain('Tonight')
    expect(page).not.toContain('TierCompare')
    expect(home).toContain('homeFace')
    expect(home).toContain('href="/sky"')
    expect(home).not.toContain('NextLaunchCard')
    expect(home).not.toContain('No good pass')
    expect(home).not.toContain('too bright')
    expect(home).not.toContain('HomeGlobe')
    expect(sky).toContain('OrbitNow')
    expect(read('components/orbit-now.tsx')).toContain('HomeGlobe')
    expect(home).not.toContain('FlightStrip')
    expect(home).not.toContain('Next SpaceX')
    expect(sky).toContain('Tonight')
    expect(launches).not.toContain('Next SpaceX')
    expect(launches).not.toContain('SpaceX')
    expect(copy).not.toContain('Thanksgiving')
    expect(read('components/next-launch.tsx')).toContain('VisibilityCard')
    expect(read('components/next-launch.tsx')).toContain('StatusStamp')
    expect(read('components/next-launch.tsx')).not.toContain('Trail')
  })
})
