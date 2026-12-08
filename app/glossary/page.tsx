import type { Metadata } from 'next'
import { SpaceWords } from '@/components/space-words'

export const metadata: Metadata = {
  title: 'Space words',
  description: 'Short definitions for the calls on a countdown, with a simpler line for kids mode.',
}

export default function GlossaryPage() {
  return (
    <main id="content" className="wrap page">
      <h1>Space words</h1>
      <p className="lede">Short definitions for the calls on a countdown.</p>
      <SpaceWords />
    </main>
  )
}
