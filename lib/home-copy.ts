import type { Launch } from '@/lib/types'

export const HOME_COPY = {
  kicker: 'Next launch',
  emptyTitle: 'No launch posted yet',
  see: 'Can we see it from here?',
  placeMissing: 'Place not posted',
  tonight: 'Tonight',
  checking: 'Checking the sky.',
  townKicker: 'Your town',
  townAsk: 'Where are you watching from?',
  saw: 'We saw it',
} as const

export function rocketTitle(launch: Pick<Launch, 'rocketName' | 'name'>): string {
  const rocket = launch.rocketName.trim()
  return rocket || launch.name.trim() || HOME_COPY.kicker
}

function knownMission(value: string, rocket: string): string | null {
  const mission = value.trim()
  if (!mission || mission.toLowerCase() === rocket) return null
  if (/unknown payload/i.test(mission)) return null
  return mission
}

export function missionTitle(launch: Pick<Launch, 'rocketName' | 'name' | 'missionName'>): string | null {
  const rocket = launch.rocketName.trim().toLowerCase()
  const posted = knownMission(launch.missionName ?? '', rocket)
  if (posted) return posted
  const name = launch.name.trim()
  if (name.includes('|')) return knownMission(name.split('|').slice(1).join('|'), rocket)
  return knownMission(name, rocket)
}

export function placeLine(launch: Pick<Launch, 'padName' | 'padLocation'>): string {
  const pad = launch.padName.trim()
  const where = launch.padLocation?.trim() ?? ''
  if (!pad) return where || HOME_COPY.placeMissing
  if (!where) return pad
  const padKey = pad.toLowerCase()
  const whereKey = where.toLowerCase()
  if (whereKey.includes(padKey)) return where
  const parts = where.split(',').map((part) => part.trim()).filter(Boolean)
  const first = parts[0]?.toLowerCase() ?? ''
  if (first && (padKey.startsWith(first) || first.startsWith(padKey))) {
    const rest = parts.slice(1).join(', ')
    return rest ? `${pad}, ${rest}` : pad
  }
  return `${pad}, ${where}`
}
