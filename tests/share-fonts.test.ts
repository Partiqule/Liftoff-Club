import { describe, expect, it } from 'vitest'
import { loadShareFonts } from '@/lib/share-fonts'

describe('share image fonts', () => {
  it('loads Jost from the bundled files', async () => {
    const fonts = await loadShareFonts()
    expect(fonts.jost).not.toBeNull()
    expect(fonts.jostMedium).not.toBeNull()
    expect(fonts.jost!.byteLength).toBeGreaterThan(1000)
    expect(fonts.jostMedium!.byteLength).toBeGreaterThan(1000)
  })
})
