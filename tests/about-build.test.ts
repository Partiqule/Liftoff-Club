import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { RADAR_COPY } from '@/lib/radar'

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
}

describe('source credits', () => {
  it('keeps CelesTrak and the NASA Blue Marble credit on the family site', () => {
    const footer = read('components/footer.tsx')
    const globe = read('components/home-globe-fallback.tsx')
    const radar = Object.values(RADAR_COPY).join('\n')
    for (const text of [footer, globe, radar]) {
      expect(text).toContain('CelesTrak')
      expect(text).toContain('NASA')
      expect(text.toLowerCase()).not.toContain('walk')
      expect(text).toContain('NASA Blue Marble')
    }
  })
})
