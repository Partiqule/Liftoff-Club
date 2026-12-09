import type { HeroSubject } from '@/lib/home-tonight'

const ART = {
  rocket: { src: '/heroes/day-rocket-1170.webp', width: 1170, height: 2080, label: 'A paper rocket climbing over the sun' },
  station: { src: '/heroes/night-station-1170.webp', width: 1170, height: 2080, label: 'A paper night with the station crossing' },
  stars: { src: '/heroes/night-stars-1170.webp', width: 1170, height: 2080, label: 'A paper night with a few stars' },
} as const

export function heroArt(subject: HeroSubject) {
  return ART[subject]
}
