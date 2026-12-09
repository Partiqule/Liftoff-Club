import Link from 'next/link'
import { PRO_COPY } from '@/lib/pro/copy'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          Orbit data from <a href="https://celestrak.org">CelesTrak</a>. Launch times from{' '}
          <a href="https://thespacedevs.com/llapi">The Space Devs Launch Library 2</a>. Weather from{' '}
          <a href="https://open-meteo.com">Open-Meteo</a>. Times are a family estimate.
        </p>
        <p>
          <Link href="/glossary">Space words</Link>
          {' · '}
          <Link href="/history" prefetch={false}>History</Link>
        </p>
        <p>No ads. No accounts. Your town stays on your device.</p>
        <p>
          <Link href="/privacy">Privacy</Link>
          {' · '}
          <Link href="/support">Support</Link>
          {' · '}
          <Link href="/pro" prefetch={false}>For space teams</Link>
        </p>
        <p>Type: Luckiest Guy, Titan One, and Nunito. SIL Open Font License.</p>
        <p>{PRO_COPY.footerLine}</p>
      </div>
    </footer>
  )
}
