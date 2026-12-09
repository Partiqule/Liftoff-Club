import { Countdown } from '@/components/countdown'
import Link from 'next/link'
import { LocalTime } from '@/components/local-time'
import { StatusStamp } from '@/components/status-stamp'
import { flightKind } from '@/lib/flight-kind'
import { placeLine } from '@/lib/home-copy'

type StripLaunch = {
  id: string
  name: string
  provider: { name: string }
  rocketName: string
  missionName: string | null
  missionType: string | null
  orbitName: string | null
  orbitAbbrev: string | null
  padName: string
  padLocation: string | null
  net: string | null
  statusAbbrev: string
  statusName: string
}

function publicName(name: string): string {
  const cleaned = name.replace(/\s*\|\s*unknown payload/gi, '').replace(/unknown payload/gi, '').trim()
  return cleaned || name
}

export function FlightStrip({
  launch,
  featured = false,
}: {
  launch: StripLaunch
  featured?: boolean
}) {
  const where = placeLine(launch)
  return (
    <article className={featured ? 'featured light-strong' : 'light-mid'}>
      <Link className="strip-link" href={`/launches/${launch.id}`}>
        <div className="strip-copy">
          <StatusStamp abbrev={launch.statusAbbrev} name={launch.statusName} />
          {flightKind(launch) ? <p className="kicker">{flightKind(launch)}</p> : null}
          <h3 className="strip-name">{publicName(launch.name)}</h3>
          <p className="strip-meta">
            {launch.provider.name} · {launch.rocketName}
            <br />
            {where}
            {' · '}
            <LocalTime iso={launch.net} />
          </p>
        </div>
        <div className="strip-count">
          <Countdown net={launch.net} size={featured ? 'lg' : 'md'} />
        </div>
      </Link>
    </article>
  )
}
