import { compass8, heightPhrase } from '@/lib/geo'
import { eyeVisible } from '@/lib/sky-point'
import { formatClock } from '@/lib/time'
import type { Place, SkyPass } from '@/lib/types'

/** A station you can actually see: lit, and the sky dark enough, per the sky finder. */
export function stationVisible(pass: SkyPass): boolean {
  return pass.kind === 'iss' && pass.grade !== 'poor' && eyeVisible(pass.illuminatedAtPeak, pass.sunElevationAtPeak)
}

export type FlyoverPhase = 'coming' | 'during' | 'after'

export type Flyover = {
  pass: SkyPass
  phase: FlyoverPhase
  clock: string
  look: string
  line: string
  showButton: boolean
}

export const FLYOVER_COPY = {
  button: 'We saw it',
  back: 'Back',
  screenTitle: 'We saw it',
  nameLabel: 'First name',
  share: 'Share',
  save: 'Save image',
  saved: 'Image saved.',
  shareMissed: 'Share did not open. The image was saved instead.',
  site: 'liftoffclub.app',
  kicker: 'First look',
  unnamed: 'We saw the space station',
  named: 'saw the space station',
  shareTitle: 'We saw the space station',
  shareText: 'We saw the space station.',
  alertTitle: 'The space station flies over your house tonight',
} as const

const CARD_FONTS = 'Luckiest Guy, Titan One, and Nunito'

/** Painted on the card. These faces are SIL Open Font License. No third party photograph. */
export const SIGHTING_CREDIT = `Type: ${CARD_FONTS}. SIL Open Font License.`

export function plainClock(iso: string, timeZone: string): string {
  return formatClock(iso, timeZone).replace(/\u202f|\u00a0/g, ' ')
}

export function plainDate(iso: string, timeZone: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date)
  } catch {
    return ''
  }
}

export function townName(label: string): string {
  return label.split(',')[0]?.trim() || label.trim()
}

/** First word, letters only, kept for the picture on this device. */
export function childFirstName(raw: string): string {
  const word = raw.trim().split(/\s+/)[0] ?? ''
  return [...word].filter((char) => /\p{L}/u.test(char) || char === "'" || char === '’').slice(0, 24).join('')
}

export function lookLine(pass: SkyPass): string {
  const face = compass8(pass.riseAzimuth)
  const high = heightPhrase(pass.maxElevation)
  const peak = compass8(pass.peakAzimuth)
  if (peak === face) return `Face ${face}. Highest ${high}.`
  return `Face ${face}. Highest ${high}, toward ${peak}.`
}

export function flyoverLine(phase: FlyoverPhase, clock: string, look: string): string {
  if (phase === 'during') return `The space station is over your house now. Go outside. ${look}`
  if (phase === 'after') return `The space station flew over your house at ${clock}.`
  return `The space station flies over your house tonight at ${clock}. Go outside. ${look}`
}

export function flyoverAlert(pass: SkyPass, timeZone: string): { title: string; body: string } {
  return {
    title: FLYOVER_COPY.alertTitle,
    body: `${plainClock(pass.start, timeZone)}. Go outside. ${lookLine(pass)}`,
  }
}

type YMD = { year: number; month: number; day: number }

function zonedParts(date: Date, timeZone: string): (YMD & { hour: number; minute: number }) | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date)
    const pick = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value)
    let hour = pick('hour')
    const year = pick('year')
    const month = pick('month')
    const day = pick('day')
    const minute = pick('minute')
    if (![hour, year, month, day, minute].every((value) => Number.isFinite(value))) return null
    if (hour === 24) hour = 0
    return { year, month, day, hour, minute }
  } catch {
    return null
  }
}

function zoneOffsetMs(date: Date, timeZone: string): number | null {
  const parts = zonedParts(date, timeZone)
  if (!parts) return null
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute)
  const utc = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), date.getUTCHours(), date.getUTCMinutes())
  return asUtc - utc
}

function zonedToUtc(day: YMD, hour: number, minute: number, timeZone: string): number | null {
  const guess = Date.UTC(day.year, day.month - 1, day.day, hour, minute)
  const offset = zoneOffsetMs(new Date(guess), timeZone)
  if (offset == null) return null
  let utc = guess - offset
  const again = zoneOffsetMs(new Date(utc), timeZone)
  if (again == null) return null
  if (again !== offset) utc = guess - again
  return utc
}

function addDays(day: YMD, amount: number): YMD {
  const utc = new Date(Date.UTC(day.year, day.month - 1, day.day + amount))
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() }
}

/** This night runs from 4 in the afternoon to 8 the next morning, in the town zone. */
export function nightBounds(now: number, timeZone: string): { start: number; end: number } | null {
  const parts = zonedParts(new Date(now), timeZone)
  if (!parts) return null
  const today = { year: parts.year, month: parts.month, day: parts.day }
  const startDay = parts.hour < 8 ? addDays(today, -1) : today
  const endDay = addDays(startDay, 1)
  const start = zonedToUtc(startDay, 16, 0, timeZone)
  const end = zonedToUtc(endDay, 8, 0, timeZone)
  if (start == null || end == null) return null
  return { start, end }
}

function overlapsNight(pass: SkyPass, bounds: { start: number; end: number }): boolean {
  const start = Date.parse(pass.start)
  const end = Date.parse(pass.end)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false
  return end > bounds.start && start < bounds.end
}

export function tonightStation(passes: SkyPass[], now: number, timeZone: string): Flyover | null {
  const bounds = nightBounds(now, timeZone)
  if (!bounds) return null
  const visible = passes.filter((pass) => stationVisible(pass) && overlapsNight(pass, bounds))
  const during = visible.find((pass) => Date.parse(pass.start) <= now && now <= Date.parse(pass.end))
  const coming = visible
    .filter((pass) => Date.parse(pass.start) > now)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0]
  const after = visible
    .filter((pass) => Date.parse(pass.end) < now)
    .sort((a, b) => Date.parse(b.end) - Date.parse(a.end))[0]
  const pass = during ?? coming ?? after
  if (!pass) return null
  const phase: FlyoverPhase = during ? 'during' : coming && pass === coming ? 'coming' : 'after'
  const clock = plainClock(pass.start, timeZone)
  const look = lookLine(pass)
  return {
    pass,
    phase,
    clock,
    look,
    line: flyoverLine(phase, clock, look),
    showButton: phase !== 'coming',
  }
}

/** Nothing new until a town is saved and the sky list is ready. */
export function homeFlyover(place: Place | null, passes: SkyPass[], now: number, skyReady: boolean): Flyover | null {
  if (!place || !skyReady) return null
  return tonightStation(passes, now, place.timezone)
}

export type SightingSpec = {
  title: string
  body: string[]
  time: string
  site: string
  kicker: string
  credit: string
  shareTitle: string
  shareText: string
}

/** Words painted on the card. The share sheet text never includes the child name. */
export function sightingSpec(input: { town: string; iso: string; timeZone: string; firstName: string }): SightingSpec {
  const name = childFirstName(input.firstName)
  const town = townName(input.town)
  const date = plainDate(input.iso, input.timeZone)
  const time = plainClock(input.iso, input.timeZone)
  return {
    title: name || FLYOVER_COPY.unnamed,
    body: name ? [FLYOVER_COPY.named, town, date] : [town, date],
    time,
    site: FLYOVER_COPY.site,
    kicker: FLYOVER_COPY.kicker,
    credit: SIGHTING_CREDIT,
    shareTitle: FLYOVER_COPY.shareTitle,
    shareText: FLYOVER_COPY.shareText,
  }
}

const WEST = 270
const SOUTH = 180

export function sampleStation(start: string, end: string): SkyPass {
  return {
    id: `iss-${start}`,
    name: 'ISS',
    kind: 'iss',
    noradId: '25544',
    start,
    peak: start,
    end,
    riseAzimuth: WEST,
    peakAzimuth: SOUTH,
    setAzimuth: 90,
    maxElevation: 40,
    durationSec: 360,
    illuminatedAtPeak: true,
    sunElevationAtPeak: -18,
    setsInShadow: false,
    grade: 'good',
    gradeLabel: 'Should show',
    gradeReason: 'Bright enough for a backyard, if the clouds cooperate.',
  }
}

/** Fixed evening in Denver so a screenshot can show the sentence without a live pass. */
export function previewStation(phase: FlyoverPhase): { passes: SkyPass[]; now: number } {
  const start = '2026-12-09T01:42:00Z'
  const end = '2026-12-09T01:48:00Z'
  const now = phase === 'coming' ? Date.parse('2026-12-09T01:00:00Z') : phase === 'during' ? Date.parse('2026-12-09T01:44:00Z') : Date.parse('2026-12-09T02:30:00Z')
  return { passes: [sampleStation(start, end)], now }
}
