import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { RADAR_COPY } from '@/lib/radar'

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
}

describe('source credits', () => {
  it('keeps CelesTrak and the NASA Blue Marble credit in the family footer', () => {
    const footer = read('components/footer.tsx')
    expect(footer).toContain('CelesTrak')
    expect(footer).toContain('NASA Blue Marble')
    expect(footer.toLowerCase()).not.toContain('walk')
    expect(read('lib/sky-point.ts')).toContain('CelesTrak')
    expect(read('components/home-globe-fallback.tsx')).not.toContain('NASA Blue Marble')
    expect(Object.values(RADAR_COPY).join('\n')).not.toContain('NASA Blue Marble')
  })
})
