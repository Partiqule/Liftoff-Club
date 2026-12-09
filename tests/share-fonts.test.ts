import { describe, expect, it } from 'vitest'
import { loadShareFonts } from '@/lib/share-fonts'

describe('share image fonts', () => {
  it('loads Luckiest Guy and Nunito from the bundled files', async () => {
    const fonts = await loadShareFonts()
    expect(fonts.luckiest).not.toBeNull()
    expect(fonts.nunito).not.toBeNull()
    expect(fonts.luckiest!.byteLength).toBeGreaterThan(1000)
    expect(fonts.nunito!.byteLength).toBeGreaterThan(1000)
  })
})
