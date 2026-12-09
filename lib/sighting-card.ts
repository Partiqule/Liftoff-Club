import type { SightingSpec } from '@/lib/flyover'

/** Portrait 4:5. Sharp on a phone, and a natural fit in Messages and Instagram. */
export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1350

export type CardFonts = {
  display: string
  text: string
  label: string
}

export type CardPaint = {
  canvas: { width: number; height: number }
  fillStyle: string
  strokeStyle: string
  lineWidth: number
  globalAlpha: number
  font: string
  letterSpacing: string
  textAlign: CanvasTextAlign
  textBaseline: CanvasTextBaseline
  fillRect(x: number, y: number, w: number, h: number): void
  fillText(text: string, x: number, y: number): void
  measureText(text: string): { width: number }
  beginPath(): void
  arc(x: number, y: number, radius: number, start: number, end: number): void
  stroke(): void
  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): {
    addColorStop(offset: number, color: string): void
  }
}

const CREAM = '#f3e9d2'
const NAVY = '#173f4f'
const TEAL = '#1f6f78'
const MUSTARD = '#e8b23a'
const OLIVE = '#6b7c3a'
const CORAL = '#f0b7a2'
const BROWN = '#6a442c'

function disk(ctx: CardPaint, cx: number, cy: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
  gradient.addColorStop(0, color)
  gradient.addColorStop(0.98, color)
  gradient.addColorStop(1, 'rgba(243, 233, 210, 0)')
  ctx.fillStyle = gradient as unknown as string
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
}

function stitches(ctx: CardPaint, cx: number, cy: number, radius: number, count: number, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  const step = (Math.PI * 2) / count
  for (let index = 0; index < count; index += 1) {
    const start = index * step
    ctx.beginPath()
    ctx.arc(cx, cy, radius, start, start + step * 0.42)
    ctx.stroke()
  }
}

/**
 * A round stitched patch. The child name is only drawn here.
 * Callers must not send it anywhere.
 */
export function paintSighting(ctx: CardPaint, spec: SightingSpec, fonts: CardFonts): void {
  ctx.canvas.width = CARD_WIDTH
  ctx.canvas.height = CARD_HEIGHT
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.letterSpacing = '0px'
  ctx.globalAlpha = 1
  ctx.fillStyle = CREAM
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  const cx = 540
  const cy = 500
  const radius = 340
  disk(ctx, cx, cy, radius + 28, MUSTARD)
  disk(ctx, cx, cy, radius, TEAL)
  disk(ctx, cx - 40, cy - 90, 70, MUSTARD)
  ctx.fillStyle = CREAM
  ctx.fillRect(cx - 120, cy - 40, 150, 36)
  ctx.fillStyle = CORAL
  ctx.fillRect(cx + 40, cy - 70, 120, 28)
  ctx.fillStyle = OLIVE
  ctx.fillRect(cx - 180, cy + 40, 360, 70)
  ctx.fillStyle = CREAM
  ctx.fillRect(cx - 160, cy + 80, 320, 50)
  ctx.fillStyle = '#f7f3ea'
  ctx.fillRect(cx + 70, cy - 150, 16, 70)
  ctx.fillStyle = NAVY
  ctx.fillRect(cx + 66, cy - 120, 24, 6)
  ctx.fillStyle = MUSTARD
  ctx.fillRect(cx + 60, cy - 84, 36, 22)
  ctx.fillStyle = BROWN
  ctx.fillRect(cx - 40, cy + 20, 16, 36)
  ctx.fillRect(cx + 10, cy + 28, 12, 28)
  stitches(ctx, cx, cy, radius - 10, 64, CREAM, 6)
  stitches(ctx, cx, cy, radius + 8, 72, NAVY, 5)

  ctx.fillStyle = CREAM
  ctx.font = `400 42px ${fonts.display}, Arial, sans-serif`
  const banner = 'WE SAW IT'
  const date = spec.body[spec.body.length - 1] ?? ''
  ctx.fillText(banner, cx, cy - radius + 78)
  ctx.fillText(date, cx, cy + radius - 70)

  ctx.fillStyle = NAVY
  ctx.font = `700 36px ${fonts.text}, Arial, sans-serif`
  const family = spec.title && spec.title !== 'We saw the space station' ? `The ${spec.title} family saw it!` : 'We saw it!'
  const below = cy + radius
  ctx.fillText(family, cx, below + 64)
  ctx.font = `400 28px ${fonts.text}, Arial, sans-serif`
  ctx.fillText(spec.title, cx, below + 108)
  spec.body.forEach((line, index) => {
    ctx.fillText(line, cx, below + 156 + index * 34)
  })
  ctx.fillText(spec.time, cx, below + 190 + spec.body.length * 34)
  ctx.font = `400 22px ${fonts.label}, Arial, sans-serif`
  ctx.fillText(spec.site, cx, 1260)
  ctx.fillText(spec.credit, cx, 1300)
}

export function readCardFonts(): CardFonts {
  const root = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) => root.getPropertyValue(name).trim() || fallback
  return {
    display: read('--font-luckiest', 'Luckiest Guy'),
    text: read('--font-nunito', 'Nunito'),
    label: read('--font-titan', 'Titan One'),
  }
}
