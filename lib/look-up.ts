import { plainClock } from '@/lib/flyover'
import { signedAngle } from '@/lib/sky-point'

/** Coarse land boxes for a parent sentence. The ocean is the honest fallback. */
const LAND: { name: string; south: number; north: number; west: number; east: number }[] = [
  { name: 'Brazil', south: -34, north: 6, west: -74, east: -34 },
  { name: 'the United States', south: 24, north: 49, west: -125, east: -66 },
  { name: 'Canada', south: 49, north: 70, west: -141, east: -52 },
  { name: 'Mexico', south: 14, north: 33, west: -118, east: -86 },
  { name: 'Argentina', south: -55, north: -21, west: -73, east: -53 },
  { name: 'Chile', south: -56, north: -17, west: -76, east: -66 },
  { name: 'Colombia', south: -4, north: 13, west: -79, east: -66 },
  { name: 'Europe', south: 36, north: 60, west: -10, east: 30 },
  { name: 'the United Kingdom', south: 50, north: 59, west: -8, east: 2 },
  { name: 'Africa', south: -35, north: 37, west: -18, east: 52 },
  { name: 'India', south: 6, north: 36, west: 68, east: 98 },
  { name: 'China', south: 18, north: 54, west: 73, east: 135 },
  { name: 'Japan', south: 30, north: 46, west: 129, east: 146 },
  { name: 'Australia', south: -44, north: -10, west: 112, east: 154 },
  { name: 'Russia', south: 50, north: 70, west: 28, east: 180 },
]

export function countryAt(lat: number, lon: number): string {
  const hits = LAND.filter((box) => lat >= box.south && lat <= box.north && lon >= box.west && lon <= box.east)
  if (hits.length === 0) return 'the ocean'
  hits.sort((a, b) => (a.north - a.south) * (a.east - a.west) - (b.north - b.south) * (b.east - b.west))
  return hits[0].name
}

export function passClock(at: number, timeZone: string): string {
  const date = new Date(at)
  let weekday = ''
  try {
    weekday = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' }).format(date)
  } catch {
    weekday = ''
  }
  const clock = plainClock(date.toISOString(), timeZone)
  return weekday ? `${weekday} at ${clock}` : clock
}

/** The one line under the globe. Times come from a real pass. */
export function globeLine(input: {
  country: string
  nextAt: number | null
  timeZone: string
  others: number
}): string {
  const where = `The space station is over ${input.country}.`
  const when = input.nextAt == null ? '' : ` It's over us ${passClock(input.nextAt, input.timeZone)}.`
  const more =
    input.others > 0
      ? ` ${input.others} more satellite${input.others === 1 ? '' : 's'} pass over you in the next two days.`
      : ''
  return `${where}${when}${more}`
}

export function nothingUpLine(nextAt: number | null, timeZone: string): string {
  if (nextAt == null) return 'Nothing up right now.'
  return `Nothing up right now. Next: ${passClock(nextAt, timeZone)}.`
}

export type CompassPhrase = 'Turn right' | 'Turn left' | 'Keep turning' | 'Now look up a little' | 'Look up now!' | 'There it is!'

export function compassCue(input: {
  heading: number | null
  azimuth: number
  cameraElevation: number | null
  targetElevation: number
}): { phrase: CompassPhrase; arrow: number; found: boolean } {
  if (input.heading == null) return { phrase: 'Keep turning', arrow: 90, found: false }
  const turn = signedAngle(input.azimuth - input.heading)
  const look = input.cameraElevation == null ? 40 : input.targetElevation - input.cameraElevation
  if (Math.abs(turn) <= 18 && look <= 12 && look >= -18) return { phrase: 'There it is!', arrow: 0, found: true }
  if (Math.abs(turn) > 70) return { phrase: 'Keep turning', arrow: turn, found: false }
  if (turn > 18) return { phrase: 'Turn right', arrow: 90, found: false }
  if (turn < -18) return { phrase: 'Turn left', arrow: -90, found: false }
  if (look > 28) return { phrase: 'Look up now!', arrow: 0, found: false }
  return { phrase: 'Now look up a little', arrow: 0, found: false }
}

/** What the full screen says when the phone is aimed. No company names. */
export function foundLine(name: string, kind: string): { title: string; note: string | null } {
  if (kind === 'station' || /iss|zarya|space station/i.test(name)) {
    return { title: 'There it is! The space station!', note: 'Astronauts live up there right now.' }
  }
  if (/tiangong|tianhe/i.test(name)) {
    return { title: 'There it is! Tiangong!', note: 'Astronauts live up there right now.' }
  }
  if (kind === 'hubble' || /hubble/i.test(name)) {
    return { title: 'There it is! Hubble!', note: 'It is a telescope in space.' }
  }
  if (/noaa|metop|weather|dmsp|meteor|goes\b|himawari|meteosat/i.test(name)) {
    return { title: 'There it is! A weather satellite!', note: 'It watches the clouds.' }
  }
  if (kind === 'starlink') return { title: 'There it is! A satellite train!', note: null }
  const plain = plainSatName(name, kind)
  return { title: `There it is! ${plain}!`, note: null }
}

export function plainSatName(name: string, kind: string): string {
  if (kind === 'station' || /iss|zarya/i.test(name)) return 'Space station'
  if (/tiangong|tianhe/i.test(name)) return 'Tiangong'
  if (kind === 'hubble' || /hubble/i.test(name)) return 'Hubble'
  if (kind === 'starlink') return 'Satellite train'
  const short = name.replace(/\s*\([^)]*\)/g, '').trim()
  return short.split(/\s+/).slice(0, 3).join(' ') || 'Satellite'
}

export const ISS_NORAD = '25544'

export function globeIds(objects: { noradId: string }[], passing: string[]): string[] {
  const wanted = new Set(passing)
  wanted.add(ISS_NORAD)
  return objects.filter((object) => wanted.has(object.noradId)).map((object) => object.noradId)
}
