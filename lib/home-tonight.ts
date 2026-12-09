import { nightBounds, tonightStation, plainClock, plainDate, type Flyover } from '@/lib/flyover'
import { HOME_COPY, rocketTitle } from '@/lib/home-copy'
import type { HomeCard } from '@/lib/home-card'
import { daylightPass, seeablePass } from '@/lib/planner'
import { zoneAbbrev } from '@/lib/pro/time'
import type { Place, SkyPass } from '@/lib/types'
import { seeLaunch } from '@/lib/visibility'
import { NO_GOOD_PASS } from '@/lib/tonight-voice'

export const NO_PASS_WEEK = 'No good pass this week.'

export type HomeTonight =
  | { kind: 'need-town' }
  | { kind: 'checking' }
  | { kind: 'station'; flyover: Flyover; line: string }
  | { kind: 'launch'; line: string; launch: HomeCard }
  | { kind: 'none'; line: string; next: string | null; bright: boolean }

export type HeroSubject = 'rocket' | 'station' | 'stars'

/** The picture and the sentence are the same subject. */
export function heroSubject(answer: HomeTonight): HeroSubject {
  if (answer.kind === 'launch') return 'rocket'
  if (answer.kind === 'station') return 'station'
  return 'stars'
}

export function homePoster(answer: HomeTonight): { title: string; face: string | null } {
  if (answer.kind === 'station') {
    const face = answer.flyover.look.split('. ')[0] ?? ''
    return { title: `Tonight, ${answer.flyover.clock}.`, face: face.endsWith('.') ? face : `${face}.` }
  }
  if (answer.kind === 'launch') {
    const time = answer.line.match(/tonight at ([^.]+)\./)
    const look = answer.line.match(/Look (\w+)\./)
    return { title: time ? `Tonight, ${time[1]}.` : 'Tonight.', face: look ? `Look ${look[1]}.` : null }
  }
  if (answer.kind === 'checking') return { title: 'Checking the sky.', face: null }
  if (answer.kind === 'none') return { title: answer.line, face: answer.next }
  return { title: 'Where are you watching from?', face: null }
}

/** Home shows one line and one button. Sky keeps the longer no-pass answer. */
export function homeFace(answer: HomeTonight): { line: string; button: 'see' | 'sky' } {
  if (answer.kind === 'station') {
    const raw = answer.flyover.look.split('. ')[0]?.trim() ?? ''
    const face = raw ? (raw.endsWith('.') ? raw : `${raw}.`) : ''
    return { line: face ? `Tonight, ${answer.flyover.clock}. ${face}` : `Tonight, ${answer.flyover.clock}.`, button: 'see' }
  }
  if (answer.kind === 'launch') return { line: answer.line, button: 'see' }
  if (answer.kind === 'checking') return { line: 'Checking the sky.', button: 'sky' }
  if (answer.kind === 'need-town') return { line: HOME_COPY.townAsk, button: 'sky' }
  return { line: HOME_COPY.invite, button: 'sky' }
}

/** A launch the family might see during this town's night. */
export function visibleLaunchTonight(launches: HomeCard[], place: Place, now: number): HomeCard | null {
  const bounds = nightBounds(now, place.timezone)
  if (!bounds) return null
  const hits = launches.filter((launch) => {
    if (!launch.net || launch.historical) return false
    const when = Date.parse(launch.net)
    if (!Number.isFinite(when) || when < bounds.start || when >= bounds.end) return false
    const verdict = seeLaunch(
      {
        name: launch.name,
        rocketName: launch.rocketName,
        provider: launch.provider,
        padLat: launch.padLat,
        padLon: launch.padLon,
        padName: launch.padName,
        precision: launch.precision,
        net: launch.net,
        windowEnd: null,
      },
      place,
      new Date(when),
    )
    return verdict.grade === 'likely' || verdict.grade === 'maybe'
  })
  hits.sort((a, b) => Date.parse(a.net ?? '') - Date.parse(b.net ?? ''))
  return hits[0] ?? null
}

export function launchTonightLine(launch: HomeCard, place: Place): string {
  const when = launch.net ? Date.parse(launch.net) : NaN
  const verdict = seeLaunch(
    {
      name: launch.name,
      rocketName: launch.rocketName,
      provider: launch.provider,
      padLat: launch.padLat,
      padLon: launch.padLon,
      padName: launch.padName,
      precision: launch.precision,
      net: launch.net,
      windowEnd: null,
    },
    place,
    Number.isFinite(when) ? new Date(when) : new Date(),
  )
  const abbrev = launch.net ? zoneAbbrev(place.timezone, new Date(launch.net)).replace(/[—–-]/g, ' ') : ''
  const clock = launch.net ? `${plainClock(launch.net, place.timezone)} ${abbrev}`.trim() : ''
  const look = verdict.direction ? ` Look ${verdict.direction}.` : ''
  const rocket = rocketTitle(launch)
  if (!clock) return `You might see ${rocket} tonight.${look}`
  return `You might see ${rocket} tonight at ${clock}.${look}`
}

/**
 * Home answers this town's night first.
 * A good station pass, then a launch you might see, then a plain no.
 */
export function homeTonight(input: {
  place: Place | null
  passes: SkyPass[]
  launches: HomeCard[]
  now: number
  ready: boolean
}): HomeTonight {
  if (!input.place) return { kind: 'need-town' }
  if (!input.ready) return { kind: 'checking' }
  const flyover = tonightStation(input.passes, input.now, input.place.timezone)
  if (flyover) return { kind: 'station', flyover, line: flyover.line }
  const launch = visibleLaunchTonight(input.launches, input.place, input.now)
  if (launch) return { kind: 'launch', line: launchTonightLine(launch, input.place), launch }
  const bright = input.passes.some((pass) => pass.kind === 'iss' && daylightPass(pass))
  const next = nextGoodPass(input.passes, input.now, input.place.timezone)
  if (next) return { kind: 'none', line: NO_GOOD_PASS, next: `Next one: ${next}.`, bright }
  return { kind: 'none', line: NO_PASS_WEEK, next: null, bright }
}

function nextGoodPass(passes: SkyPass[], now: number, timeZone: string): string | null {
  const week = now + 7 * 24 * 60 * 60 * 1000
  const upcoming = passes
    .filter((pass) => {
      const start = Date.parse(pass.start)
      return pass.kind === 'iss' && seeablePass(pass) && start > now && start <= week
    })
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0]
  if (!upcoming) return null
  const when = new Date(upcoming.start)
  let weekday = ''
  try {
    weekday = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' }).format(when)
  } catch {
    weekday = plainDate(upcoming.start, timeZone)
  }
  const abbrev = zoneAbbrev(timeZone, when)
  const zone = abbrev && abbrev !== 'UTC' ? ` ${abbrev}` : ''
  return `${weekday}, ${plainClock(upcoming.start, timeZone)}${zone}`
}
