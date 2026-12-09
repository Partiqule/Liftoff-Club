import type { Launch } from '@/lib/types'

export const HOME_COPY = {
  kicker: 'Next launch',
  emptyTitle: 'No launch posted yet',
  see: 'Can we see it from here?',
  invite: 'Spot rockets and the space station with your kids.',
  upTonight: "What's up tonight?",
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

const SITE_PHRASES = [
  /satellite launch centers?/gi,
  /space launch sites?/gi,
  /space launch centers?/gi,
  /launch complex\s*\d*\w*/gi,
  /launch areas?\s*[\d/\w-]*/gi,
  /space centres?/gi,
  /space centers?/gi,
  /cosmodromes?/gi,
  /spaceports?/gi,
  /\bsfs\b/gi,
  /\bsfb\b/gi,
  /\bslc[-\s]?\d+\w*/gi,
  /\brocket lab\b/gi,
  /\bspacex\b/gi,
]

function shortCountry(value: string): string {
  const name = value.trim()
  if (/people'?s republic of china/i.test(name)) return 'China'
  if (/republic of kazakhstan/i.test(name)) return 'Kazakhstan'
  if (/^usa$|united states/i.test(name)) return 'USA'
  return name
}

function siteWords(segment: string): string {
  let text = segment.replace(/\([^)]*\)/g, ' ')
  for (const phrase of SITE_PHRASES) text = text.replace(phrase, ' ')
  return text.replace(/\s+/g, ' ').trim()
}

/** Town or site, then the country. The pad complex name stays off this line. */
export function placeLine(launch: Pick<Launch, 'padName' | 'padLocation'>): string {
  const where = launch.padLocation?.trim() ?? ''
  if (!where) return launch.padName.trim() || HOME_COPY.placeMissing
  const parts = where.split(',').map((part) => part.trim()).filter(Boolean)
  if (parts.length === 1) return siteWords(parts[0]) || parts[0]
  const country = shortCountry(parts[parts.length - 1] ?? '')
  const town = parts
    .slice(0, -1)
    .map(siteWords)
    .find((part) => part.length > 2 && !/^[A-Za-z]{2}$/.test(part))
  if (!town) return country || HOME_COPY.placeMissing
  if (country.toLowerCase().includes(town.toLowerCase())) return country
  return `${town}, ${country}`
}
