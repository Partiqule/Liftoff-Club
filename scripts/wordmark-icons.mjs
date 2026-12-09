/**
 * Rasterize the hand drawn wordmark into the app icon, favicon, and OG art.
 * Run with puppeteer-core and system Chrome. Outputs are committed.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'

const src = readFileSync(new URL('../components/wordmark-art.tsx', import.meta.url), 'utf8')
const cream = src
  .slice(src.indexOf('<svg'), src.indexOf('</svg>') + 6)
  .replace('className={className}', '')
  .replace('id={filterId}', 'id="wordmark-paper"')
  .replace('fill={fill}', 'fill="#f3e9d2"')
  .replace('filter={`url(#${filterId})`}', 'filter="url(#wordmark-paper)"')
  .replaceAll('fillRule', 'fill-rule')
const navy = cream.replaceAll('#f3e9d2', '#173f4f')

function inner(markup) {
  return markup.replace(/<svg[^>]*>/, '').replace('</svg>', '')
}

function html({ background, width, height, markWidth, stacked, markup }) {
  const wide = markup.replace('<svg ', `<svg width="${markWidth}" height="${Math.round((markWidth * 78) / 760)}" `)
  const row = (box, w) => {
    const parts = box.split(' ')
    const vw = Number(parts[2])
    return `<svg viewBox="${box}" width="${w}" height="${Math.round((w * 78) / vw)}" xmlns="http://www.w3.org/2000/svg">${inner(markup)}</svg>`
  }
  const art = stacked
    ? `<div style="display:flex;flex-direction:column;align-items:center;gap:${Math.max(4, Math.round(width * 0.04))}px;width:${markWidth}px">${row('0 0 430 78', markWidth)}${row('440 0 320 78', Math.round(markWidth * 0.72))}</div>`
    : `<div style="width:${markWidth}px;line-height:0">${wide}</div>`
  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;width:${width}px;height:${height}px;background:${background};display:flex;align-items:center;justify-content:center">${art}</body></html>`
}

function ico(images) {
  const count = images.length
  let offset = 6 + count * 16
  const entries = []
  const chunks = []
  for (const image of images) {
    const size = image.size >= 256 ? 0 : image.size
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size, 0)
    entry.writeUInt8(size, 1)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(image.png.length, 8)
    entry.writeUInt32LE(offset, 12)
    entries.push(entry)
    chunks.push(image.png)
    offset += image.png.length
  }
  const dir = Buffer.alloc(6)
  dir.writeUInt16LE(1, 2)
  dir.writeUInt16LE(count, 4)
  return Buffer.concat([dir, ...entries, ...chunks])
}

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome-stable',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const page = await browser.newPage()
page.setDefaultTimeout(15000)

async function shot(file, opts) {
  await page.setViewport({ width: opts.width, height: opts.height, deviceScaleFactor: 1 })
  await page.setContent(html(opts), { waitUntil: 'domcontentloaded' })
  const png = Buffer.from(await page.screenshot({
    type: 'png',
    omitBackground: opts.background === 'transparent',
    clip: { x: 0, y: 0, width: opts.width, height: opts.height },
  }))
  writeFileSync(file, png)
  console.log('wrote', file.pathname || file)
  return png
}

const root = new URL('..', import.meta.url)
const brand = (name) => new URL(`public/brand/${name}`, root)
const appFile = (name) => new URL(`app/${name}`, root)

await shot(brand('wordmark-cream.png'), { background: 'transparent', width: 1520, height: 180, markWidth: 1480, stacked: false, markup: cream })
await shot(brand('wordmark-navy.png'), { background: 'transparent', width: 1520, height: 180, markWidth: 1480, stacked: false, markup: navy })
await shot(brand('logo-512.png'), { background: '#1f6f78', width: 512, height: 512, markWidth: 430, stacked: true, markup: cream })
await shot(brand('logo-maskable-512.png'), { background: '#1f6f78', width: 512, height: 512, markWidth: 320, stacked: true, markup: cream })
await shot(brand('logo-192.png'), { background: '#1f6f78', width: 192, height: 192, markWidth: 164, stacked: true, markup: cream })
await shot(brand('apple-touch-icon.png'), { background: '#1f6f78', width: 180, height: 180, markWidth: 154, stacked: true, markup: cream })
await shot(appFile('apple-icon.png'), { background: '#1f6f78', width: 180, height: 180, markWidth: 154, stacked: true, markup: cream })
const raw32 = await shot(brand('favicon-32.png'), { background: '#1f6f78', width: 32, height: 32, markWidth: 30, stacked: true, markup: cream })
const raw16 = await shot(brand('favicon-16.png'), { background: '#1f6f78', width: 16, height: 16, markWidth: 15, stacked: true, markup: cream })
const png32 = await sharp(raw32).ensureAlpha().png().toBuffer()
const png16 = await sharp(raw16).ensureAlpha().png().toBuffer()
writeFileSync(brand('favicon-32.png'), png32)
writeFileSync(brand('favicon-16.png'), png16)
writeFileSync(appFile('icon.png'), png32)
const icoBytes = ico([
  { size: 16, png: png16 },
  { size: 32, png: png32 },
])
writeFileSync(brand('favicon.ico'), icoBytes)
writeFileSync(appFile('favicon.ico'), icoBytes)
await browser.close()
console.log('wordmark icons written')
