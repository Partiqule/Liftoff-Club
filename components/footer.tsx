import Link from 'next/link'
import { PRO_COPY } from '@/lib/pro/copy'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          Launch times come from <a href="https://thespacedevs.com/llapi">The Space Devs Launch Library 2</a>. Orbits come from{' '}
          <a href="https://celestrak.org">CelesTrak</a>. The Earth picture is a NASA Blue Marble photograph, public domain. Weather comes from{' '}
          <a href="https://open-meteo.com">Open-Meteo</a>. Pass times are a family estimate, not a number for flying anything.
        </p>
        <p>
          <Link href="/glossary">Space words</Link> explain the calls on a countdown. <Link href="/history" prefetch={false}>History</Link> lists a few famous flights.
        </p>
        <p>No ads. No accounts. Your town stays in this browser. Bedtime quiet hours apply to alerts, not to the countdown itself.</p>
        <p>
          <Link href="/pro" prefetch={false}>Liftoff Club Pro</Link> is a separate desk for space industry teams. The family site stays free.
          {' · '}
          <Link href="/privacy">Privacy</Link>
          {' · '}
          <Link href="/support">Support</Link>
        </p>
        <p>{PRO_COPY.footerLine}</p>
      </div>
    </footer>
  )
}
