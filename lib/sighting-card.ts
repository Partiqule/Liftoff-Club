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

const VOID = '#07060f'
const INK = '#f6f3ec'
const COLD = '#c5d2e2'
const CORE = '#f3d7b0'
const QUIET = '#b7aec8'

function mulberry32(seed: number): () => number {
  let value = seed
  return () => {
    value |= 0
    value = (value + 0x6d2b79f5) | 0
    let next = Math.imul(value ^ (value >>> 15), 1 | value)
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

function wrapLines(ctx: CardPaint, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

function titleLines(ctx: CardPaint, text: string, maxWidth: number, family: string): { size: number; lines: string[] } {
  for (let size = 92; size >= 54; size -= 2) {
    ctx.font = `400 ${size}px ${family}, "Iowan Old Style", Palatino, serif`
    const lines = wrapLines(ctx, text, maxWidth)
    if (lines.length <= 3) return { size, lines }
  }
  ctx.font = `400 54px ${family}, "Iowan Old Style", Palatino, serif`
  return { size: 54, lines: wrapLines(ctx, text, maxWidth) }
}

function wash(ctx: CardPaint, x: number, y: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, 'rgba(7, 6, 15, 0)')
  ctx.fillStyle = gradient as unknown as string
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
}

/**
 * Galaxy field, then the words. No shadow and no rules.
 * The child name is only drawn here. Callers must not send it anywhere.
 */
export function paintSighting(ctx: CardPaint, spec: SightingSpec, fonts: CardFonts): void {
  ctx.canvas.width = CARD_WIDTH
  ctx.canvas.height = CARD_HEIGHT
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.letterSpacing = '0px'
  ctx.globalAlpha = 1
  ctx.fillStyle = VOID
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  wash(ctx, 180, 1180, 760, 'rgba(92, 74, 130, 0.5)')
  wash(ctx, 940, 160, 680, 'rgba(64, 96, 138, 0.4)')
  wash(ctx, 560, 820, 380, 'rgba(243, 215, 176, 0.08)')

  const random = mulberry32(20261208)
  for (let index = 0; index < 110; index += 1) {
    const x = random() * CARD_WIDTH
    const y = random() * CARD_HEIGHT
    const size = random() > 0.9 ? 2.4 : 1.3
    ctx.globalAlpha = 0.28 + random() * 0.6
    ctx.fillStyle = random() > 0.82 ? CORE : INK
    ctx.fillRect(x, y, size, size)
  }
  ctx.globalAlpha = 1

  ctx.strokeStyle = 'rgba(243, 215, 176, 0.72)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(540, 2090, 2000, Math.PI * 1.35, Math.PI * 1.65)
  ctx.stroke()

  const pad = 88
  const maxWidth = CARD_WIDTH - pad * 2
  ctx.letterSpacing = '0.22em'
  ctx.fillStyle = QUIET
  ctx.font = `400 26px ${fonts.label}, "Avenir Next", "Segoe UI", sans-serif`
  ctx.fillText(spec.kicker.toUpperCase(), pad, 250)
  ctx.letterSpacing = '0px'

  ctx.fillStyle = INK
  const title = titleLines(ctx, spec.title, maxWidth, fonts.display)
  ctx.font = `400 ${title.size}px ${fonts.display}, "Iowan Old Style", Palatino, serif`
  let y = 360
  for (const line of title.lines) {
    ctx.fillText(line, pad, y)
    y += Math.round(title.size * 1.12)
  }

  y += 28
  ctx.font = `400 40px ${fonts.text}, "Avenir Next", "Segoe UI", sans-serif`
  spec.body.forEach((line, index) => {
    const place = spec.body.length === 3 ? index === 1 : index === 0
    ctx.fillStyle = place ? INK : COLD
    ctx.fillText(line, pad, y)
    y += 58
  })

  y += 12
  ctx.fillStyle = CORE
  ctx.font = `300 36px ${fonts.label}, "Avenir Next", "Segoe UI", sans-serif`
  ctx.fillText(spec.time, pad, y)

  ctx.fillStyle = QUIET
  ctx.font = `300 18px ${fonts.label}, "Avenir Next", "Segoe UI", sans-serif`
  ctx.fillText(spec.credit, pad, 1236)
  ctx.font = `400 22px ${fonts.label}, "Avenir Next", "Segoe UI", sans-serif`
  ctx.fillText(spec.site, pad, 1284)
}

export function readCardFonts(): CardFonts {
  const root = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) => root.getPropertyValue(name).trim() || fallback
  return {
    display: read('--font-gloock', 'Palatino'),
    text: read('--font-inclusive', 'sans-serif'),
    label: read('--font-barlow', 'sans-serif'),
  }
}
