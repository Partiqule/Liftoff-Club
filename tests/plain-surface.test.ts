import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { statusWords } from '@/components/status-stamp'

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
}

describe('status words have no drawn line', () => {
  it('says ready to fly as words only', () => {
    expect(statusWords('Go for Launch')).toBe('Ready to fly')
    const stamp = read('components/status-stamp.tsx')
    const strip = read('components/flight-strip.tsx')
    const home = read('components/next-launch.tsx')
    expect(stamp).not.toContain('<svg')
    expect(stamp).not.toContain('Trail')
    expect(strip).not.toContain('Trail')
    expect(home).toContain('StatusStamp')
    expect(home).not.toContain('Trail')
  })
})

describe('decorative rules are gone', () => {
  it('uses a filled focus tint and drops rules, underlines, and input lines', () => {
    const css = read('app/globals.css')
    expect(css).toMatch(/:focus-visible \{[^}]*outline:\s*none/)
    expect(css).not.toMatch(/border-bottom:\s*1px solid/)
    expect(css).not.toMatch(/outline:\s*2px solid/)
    expect(css).not.toContain('.btn::after')
    expect(css).not.toContain('.ticket::after')
    expect(css).not.toContain('text-decoration: underline')
    expect(css).not.toMatch(/\.strip-link \{[^}]*linear-gradient/)
    expect(css).not.toMatch(/\.jobs li \{[^}]*linear-gradient/)
    expect(css).not.toMatch(/\.pass \{[^}]*linear-gradient/)
    expect(css).not.toContain('.trail {')
  })
})

describe('globe controls stay wired', () => {
  it('spins by dragging and keeps Escape and context restore', () => {
    const scene = read('components/radar-scene.tsx')
    const radar = read('components/flight-radar.tsx')
    const share = read('lib/globe-share.ts')
    const history = read('app/history/page.tsx')
    const home = read('components/home-globe.tsx')
    expect(scene).not.toContain('globe-hint')
    expect(scene).not.toContain('Tap to explore')
    expect(scene).toContain('enter()')
    expect(scene).toContain("event.key === 'Escape'")
    expect(scene).toContain('onOutside')
    expect(scene).toContain('double-tap')
    expect(radar).toContain('globeLine')
    expect(radar).not.toContain('radar-legend')
    expect(share).toContain('webglcontextlost')
    expect(share).toContain('webglcontextrestored')
    expect(home).toContain('FlightRadar')
    expect(history).toContain('OrbitGlobe')
  })
})
