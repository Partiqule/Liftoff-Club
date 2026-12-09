/**
 * Turn the poster art into phone-sized WebP and AVIF, and cut a transparent wordmark.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import puppeteer from 'puppeteer-core'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public/heroes')
const brand = join(root, 'public/brand')
mkdirSync(out, { recursive: true })
mkdirSync(brand, { recursive: true })

const sources = {
  'day-rocket': '/opt/cursor/artifacts/assets/hero_day_rocket.jpg',
  'night-station': '/opt/cursor/artifacts/assets/hero_night_station.jpg',
  'night-stars': '/opt/cursor/artifacts/assets/hero_night_stars.jpg',
}
const widths = [390, 780, 1170]

for (const [name, file] of Object.entries(sources)) {
  for (const width of widths) {
    const image = sharp(file).resize({ width, kernel: 'lanczos3', withoutEnlargement: false })
    await image.clone().webp({ quality: 78 }).toFile(join(out, `${name}-${width}.webp`))
    await image.clone().avif({ quality: 50 }).toFile(join(out, `${name}-${width}.avif`))
  }
  console.log('exported', name)
}

const html = `<!doctype html>
<meta charset="utf-8">
<style>
@font-face { font-family: Luckiest; src: url("file://${join(root, 'node_modules/@fontsource/luckiest-guy/files/luckiest-guy-latin-400-normal.woff2')}"); }
html, body { margin: 0; background: transparent; }
p {
  margin: 0;
  font-family: Luckiest, sans-serif;
  font-size: 92px;
  line-height: 1;
  letter-spacing: 0.01em;
  color: #f3e9d2;
  white-space: nowrap;
}
</style>
<p>LIFTOFF CLUB</p>`
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome-stable',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1100, height: 160, deviceScaleFactor: 2 })
await page.setContent(html, { waitUntil: 'load' })
const box = await page.$('p')
const png = await box.screenshot({ type: 'png', omitBackground: true })
await browser.close()
const word = sharp(png).trim()
await word.clone().png().toFile(join(brand, 'wordmark.png'))
await word.clone().webp({ quality: 90 }).toFile(join(brand, 'wordmark.webp'))
const meta = await sharp(join(brand, 'wordmark.png')).metadata()
writeFileSync(join(out, 'sizes.json'), JSON.stringify({ wordmark: meta, widths }, null, 2))
console.log('wordmark', meta.width, meta.height)
