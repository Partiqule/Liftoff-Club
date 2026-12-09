/** Flat cut paper colors. Action orange is the deepest red orange that keeps navy text at WCAG AA. */
export const CUT = {
  navy: '#173f4f',
  cream: '#f3e9d2',
  teal: '#1f6f78',
  mustard: '#e8b23a',
  action: '#e8924a',
  olive: '#6b7c3a',
  sage: '#8a9a62',
  turquoise: '#3e8f86',
} as const

function channel(hex: string, index: number): number {
  const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export function contrast(a: string, b: string): number {
  const lum = (hex: string) => 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2)
  const hi = Math.max(lum(a), lum(b))
  const lo = Math.min(lum(a), lum(b))
  return (hi + 0.05) / (lo + 0.05)
}

/** Night hero after local sunset, or when tonight is a station pass in the dark. */
export function paperNight(input: { sunElevation: number | null; stationAfterDark: boolean }): boolean {
  if (input.stationAfterDark) return true
  return input.sunElevation != null && input.sunElevation < 0
}
