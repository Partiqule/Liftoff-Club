import type { Metadata } from 'next'
import Link from 'next/link'
import { FlightStrip } from '@/components/flight-strip'
import { SourceNote } from '@/components/source-note'
import { isLocalSite, siteUrl } from '@/lib/site'
import { webcalFeedUrl } from '@/lib/calendar'
import { boardSlice } from '@/lib/board-window'
import { getLaunches } from '@/lib/launches'
import { filterLaunches, isStillAhead } from '@/lib/schedule'

export const metadata: Metadata = {
  title: 'Launches',
  description: 'Upcoming launches worldwide, with a calendar you can subscribe to when a rocket slips.',
}

function launchesHref(filter: { who?: string; when?: string }, offset: number): string {
  const params = new URLSearchParams()
  if (filter.who) params.set('who', filter.who)
  if (filter.when) params.set('when', filter.when)
  if (offset > 0) params.set('offset', String(offset))
  const query = params.toString()
  return query ? `/launches?${query}` : '/launches'
}

export default async function LaunchesPage({
  searchParams,
}: {
  searchParams: Promise<{ who?: string; when?: string; offset?: string }>
}) {
  const query = await searchParams
  const who = query.who === 'crew' ? query.who : undefined
  const when = query.when === 'week' ? query.when : undefined
  const offset = Number(query.offset)
  const board = await getLaunches()
  const filtered = filterLaunches(board.launches, { who, when })
  const ahead = filtered.filter((launch) => isStillAhead(launch))
  const recent = filtered.filter((launch) => !isStillAhead(launch))
  const shown = boardSlice(ahead, offset)
  const filter = { who, when }
  const base = siteUrl()
  const local = isLocalSite(base)
  const webcal = webcalFeedUrl(base)
  const httpsFeed = `${base}/calendar/feed.ics`
  return (
    <main id="content" className="wrap page">
      <p className="kicker">Upcoming</p>
      <h1>Launches</h1>
      <p className="lede">Every upcoming launch on the public list. Times refresh every few minutes.</p>
      <SourceNote board={board} />
      <nav className="filters" aria-label="Filter launches">
        <Link href="/launches" aria-current={!who && !when ? 'page' : undefined}>
          All
        </Link>
        <Link href="/launches?who=crew" aria-current={who === 'crew' ? 'page' : undefined}>
          People flying
        </Link>
        <Link href="/launches?when=week" aria-current={when === 'week' ? 'page' : undefined}>
          This week
        </Link>
      </nav>
      {ahead.length === 0 ? <p className="note">Nothing in this filter is still ahead.</p> : null}
      <ul className="board">
        {shown.items.map((launch) => (
          <li key={launch.id}>
            <FlightStrip launch={launch} />
          </li>
        ))}
      </ul>
      {shown.prevStart != null || shown.nextStart != null ? (
        <p className="note">
          {shown.prevStart != null ? <Link href={launchesHref(filter, shown.prevStart)}>Earlier launches</Link> : null}
          {shown.prevStart != null && shown.nextStart != null ? ' · ' : null}
          {shown.nextStart != null ? <Link href={launchesHref(filter, shown.nextStart)}>More launches</Link> : null}
        </p>
      ) : null}
      {shown.start === 0 && recent.length > 0 ? (
        <section>
          <div className="section-head">
            <h2>Just happened</h2>
          </div>
          <ul className="board">
            {recent.map((launch) => (
              <li key={launch.id}>
                <FlightStrip launch={launch} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section>
        <div className="section-head">
          <h2>Calendar</h2>
        </div>
        <p className="lede">Add the launches to your calendar. A slip updates the same event.</p>
        {local ? <p className="note">This copy is running on your computer, so a phone cannot subscribe yet. You can still download any single launch.</p> : null}
        <div className="tickets">
          <a className="ticket" href={httpsFeed}>
            Download feed
          </a>
          <a className="ticket" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`}>
            Google subscribe
          </a>
          <a className="ticket" href={webcal}>
            Apple subscribe
          </a>
        </div>
      </section>
    </main>
  )
}
