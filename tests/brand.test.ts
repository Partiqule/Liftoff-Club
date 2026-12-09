import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import sharp from 'sharp'

const files = [
  'public/brand/logo-original.jpg',
  'public/brand/logo-512.png',
  'public/brand/logo-192.png',
  'public/brand/apple-touch-icon.png',
  'public/brand/favicon-32.png',
  'public/brand/favicon-16.png',
  'public/brand/favicon.ico',
  'app/icon.png',
  'app/apple-icon.png',
  'app/favicon.ico',
  'public/brand/share-saturn-v3.png',
  'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',
  'store/app-icon-1024.png',
]

describe('official mark', () => {
  it('keeps the original and the web sizes', () => {
    for (const file of files) {
      expect(existsSync(path.join(process.cwd(), file)), file).toBe(true)
    }
  })

  it('uses the Saturn badge at 1024 with no alpha, and the new share card', async () => {
    const icon = await sharp(path.join(process.cwd(), 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')).metadata()
    expect(icon.width).toBe(1024)
    expect(icon.height).toBe(1024)
    expect(icon.hasAlpha).toBe(false)
    const share = await sharp(path.join(process.cwd(), 'public/brand/share-saturn-v3.png')).metadata()
    expect(share.width).toBe(1200)
    expect(share.height).toBe(630)
    const layout = readFileSync(path.join(process.cwd(), 'app/layout.tsx'), 'utf8')
    const manifest = readFileSync(path.join(process.cwd(), 'app/manifest.ts'), 'utf8')
    const line = 'Spot rockets and the space station with your kids.'
    expect(layout).toContain(line)
    expect(layout).toContain('/brand/share-saturn-v3.png')
    expect(layout).not.toContain('Look up together')
    expect(layout).not.toContain('Launches and the night sky')
    expect(manifest).toContain(line)
    expect(manifest).not.toContain('family companion')
  })
})
