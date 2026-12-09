import type { Metadata } from 'next'
import { OrbitNow } from '@/components/orbit-now'
import { SkyBoard } from '@/components/sky-board'
import { Tonight } from '@/components/tonight'
import { toHomeCard } from '@/lib/home-card'
import { getLaunches } from '@/lib/launches'
import { homeCandidates } from '@/lib/schedule'

export const metadata: Metadata = {
  title: 'Tonight’s sky',
  description: 'The space station and a sample of Starlink passes for your town, and whether the clouds will hide them.',
}

export const revalidate = 300

export default async function SkyPage() {
  const board = await getLaunches()
  const candidates = homeCandidates(board.launches).map(toHomeCard)
  return (
    <main id="content">
      <Tonight launches={candidates} />
      <OrbitNow launches={candidates} />
      <SkyBoard />
    </main>
  )
}
