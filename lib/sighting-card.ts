import type { SightingSpec } from '@/lib/flyover'
import { MUSTARD_MARK, NAVY, PAPER, QUIET, RED_MARK } from '@/lib/palette'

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

const STACK = '"Futura", "Trebuchet MS", sans-serif'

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
  for (let size = 84; size >= 46; size -= 2) {
    ctx.font = `500 ${size}px ${family}, ${STACK}`
    const lines = wrapLines(ctx, text, maxWidth)
    if (lines.length <= 3) return { size, lines }
  }
  ctx.font = `500 46px ${family}, ${STACK}`
  return { size: 46, lines: wrapLines(ctx, text, maxWidth) }
}

function disk(ctx: CardPaint, cx: number, cy: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
  gradient.addColorStop(0, color)
  gradient.addColorStop(0.985, color)
  gradient.addColorStop(1, 'rgba(243, 235, 221, 0)')
  ctx.fillStyle = gradient as unknown as string
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
}

/** Short arcs around a circle, so the rim reads as stitches rather than a rule. */
function stitches(ctx: CardPaint, cx: number, cy: number, radius: number, count: number, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  const step = (Math.PI * 2) / count
  const span = step * 0.46
  for (let index = 0; index < count; index += 1) {
    const start = index * step
    ctx.beginPath()
    ctx.arc(cx, cy, radius, start, start + span)
    ctx.stroke()
  }
}

/**
 * A round stitched badge on paper. No shadow and no top arc.
 * The child name is only drawn here. Callers must not send it anywhere.
 */
export function paintSighting(ctx: CardPaint, spec: SightingSpec, fonts: CardFonts): void {
  ctx.canvas.width = CARD_WIDTH
  ctx.canvas.height = CARD_HEIGHT
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.letterSpacing = '0px'
  ctx.globalAlpha = 1
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  ctx.globalAlpha = 0.16
  ctx.fillStyle = NAVY
  for (let y = 10; y < CARD_HEIGHT; y += 16) {
    for (let x = 10; x < CARD_WIDTH; x += 16) {
      ctx.fillRect(x, y, 1.8, 1.8)
    }
  }
  ctx.globalAlpha = 1

  const cx = 540
  const cy = 600
  const radius = 400
  disk(ctx, cx, cy, radius + 36, MUSTARD_MARK)
  disk(ctx, cx, cy, radius, NAVY)

  ctx.globalAlpha = 0.14
  ctx.fillStyle = PAPER
  const weave = radius - 36
  for (let y = cy - weave; y < cy + weave; y += 11) {
    for (let x = cx - weave; x < cx + weave; x += 9) {
      const dx = x - cx
      const dy = y - cy
      if (dx * dx + dy * dy < weave * weave) ctx.fillRect(x, y, 5, 1.3)
    }
  }
  ctx.globalAlpha = 1

  stitches(ctx, cx, cy, radius + 18, 72, NAVY, 7)
  stitches(ctx, cx, cy, radius - 8, 64, PAPER, 5)
  stitches(ctx, cx, cy, radius - 36, 48, RED_MARK, 4)

  const maxWidth = 640
  ctx.letterSpacing = '0.28em'
  ctx.fillStyle = MUSTARD_MARK
  ctx.font = `500 26px ${fonts.label}, ${STACK}`
  const kicker = spec.kicker.toUpperCase()
  ctx.letterSpacing = '0px'

  ctx.fillStyle = PAPER
  const title = titleLines(ctx, spec.title, maxWidth, fonts.display)
  const titleStep = Math.round(title.size * 1.08)
  const bodyStep = 52
  const block =
    44 + title.lines.length * titleStep + 18 + spec.body.length * bodyStep + 16 + 48
  let y = cy - block / 2 + 16

  ctx.letterSpacing = '0.28em'
  ctx.fillStyle = MUSTARD_MARK
  ctx.font = `500 26px ${fonts.label}, ${STACK}`
  ctx.fillText(kicker, cx, y)
  ctx.letterSpacing = '0px'
  y += 44

  ctx.fillStyle = PAPER
  ctx.font = `500 ${title.size}px ${fonts.display}, ${STACK}`
  for (const line of title.lines) {
    ctx.fillText(line, cx, y)
    y += titleStep
  }

  y += 18
  ctx.font = `400 34px ${fonts.text}, ${STACK}`
  spec.body.forEach((line, index) => {
    const place = spec.body.length === 3 ? index === 1 : index === 0
    ctx.fillStyle = place ? MUSTARD_MARK : PAPER
    ctx.fillText(line, cx, y)
    y += bodyStep
  })

  y += 16
  ctx.fillStyle = MUSTARD_MARK
  ctx.font = `500 40px ${fonts.label}, ${STACK}`
  ctx.fillText(spec.time, cx, y)

  ctx.fillStyle = NAVY
  ctx.font = `500 26px ${fonts.label}, ${STACK}`
  ctx.fillText(spec.site, cx, cy + radius + 78)
  ctx.fillStyle = QUIET
  ctx.font = `400 16px ${fonts.label}, ${STACK}`
  ctx.fillText(spec.credit, cx, cy + radius + 118)
}

export function readCardFonts(): CardFonts {
  const root = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) => root.getPropertyValue(name).trim() || fallback
  const face = read('--font-jost', 'Jost')
  return { display: face, text: face, label: face }
}
