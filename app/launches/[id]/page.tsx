import type { Metadata } from 'next'
import path from 'node:path'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { GlossaryText } from '@/components/glossary-text'
import { CalendarLinks } from '@/components/calendar-links'
import { Countdown } from '@/components/countdown'
import { LocalTime } from '@/components/local-time'
import { LaunchViewed } from '@/components/analytics'
import { LaunchRemind } from '@/components/launch-remind'
import { ShareLaunch } from '@/components/share-launch'
import { StatusStamp } from '@/components/status-stamp'
import { VisibilityCard } from '@/components/visibility-card'
import { LaunchReviewCard } from '@/components/launch-review'
import { PredictionsSection } from '@/components/predictions-section'
import { WatchCard } from '@/components/watch-card'
import { explainLaunch } from '@/lib/explain'
import { previewForLaunch, readPreviewFile } from '@/lib/launch-preview'
import { predictionForLaunch } from '@/lib/prediction-feed'
import { getLaunch, getLaunches, launchesToPrerender } from '@/lib/launches'
import { publishedReason } from '@/lib/slip'
import { spotsForLaunch } from '@/lib/viewing-spots'
import { HOME_COPY } from '@/lib/home-copy'
import { siteUrl } from '@/lib/site'

export const revalidate = 3600

export async function generateStaticParams() {
  const board = await getLaunches()
  return launchesToPrerender(board.launches).map((launch) => ({ id: launch.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const launch = await getLaunch(id)
  if (!launch) return { title: 'Launch' }
  return {
    title: launch.name,
    description: launch.missionDescription?.slice(0, 180) ?? `${launch.provider.name} · ${launch.rocketName}`,
  }
}

export default async function LaunchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ watch?: string; predict?: string }>
}) {
  const { id } = await params
  const query = await searchParams
  const launch = await getLaunch(id)
  if (!launch) notFound()
  const sample = query.predict === 'graded' || query.predict === 'before' ? query.predict : null
  const prediction = await predictionForLaunch(launch, sample)
  const preview =
    query.watch === 'fixture'
      ? await readPreviewFile(path.join(process.cwd(), 'tests', 'fixtures', 'watch-preview.json'))
      : await previewForLaunch(launch)
  const story = await explainLaunch(launch)
  const loose = /day|month|year|quarter|week/i.test(launch.precision ?? '')
  const reason = publishedReason(launch)
  const spots = spotsForLaunch(launch.padName, launch.padLocation)
  return (
    <main id="content" className="wrap page">
      <LaunchViewed />
      <p className="kicker">
        {launch.provider.name} · {launch.padLocation ?? launch.padName}
      </p>
      <div className="detail-top">
        <StatusStamp abbrev={launch.statusAbbrev} name={launch.statusName} />
        <h1>{launch.name}</h1>
        <Countdown net={launch.net} size="lg" />
        <p className="meta">
          <LocalTime iso={launch.net} />
          {launch.windowEnd ? (
            <>
              {' '}
              · until <LocalTime iso={launch.windowEnd} />
            </>
          ) : null}
          {loose ? ' · the clock can still move' : null}
        </p>
        <p className="next-see">
          <a className="btn" href="#from-here">
            {HOME_COPY.see}
          </a>
        </p>
        <LaunchRemind launchId={launch.id} />
        <ShareLaunch name={launch.name} net={launch.net} url={`${siteUrl()}/launches/${launch.id}`} />
      </div>
      <div className="detail-grid">
        <article>
          {preview ? <WatchCard preview={preview} /> : null}
          {prediction && prediction.predictions.some((item) => item.grade) ? (
            <LaunchReviewCard review={prediction.review} predictions={prediction.predictions} />
          ) : null}
          {prediction ? <PredictionsSection record={prediction} /> : null}
          <p className="kicker">What this is</p>
          <p className="story when-kid">
            <GlossaryText text={story.kid} />
          </p>
          <p className="story when-adult">
            <GlossaryText text={story.adult} />
          </p>
          <div id="from-here">
            <VisibilityCard launch={launch} />
          </div>
        </article>
        <aside>
          <p className="kicker">The details</p>
          <dl className="plate">
            <dt>Rocket</dt>
            <dd>{launch.rocketName}</dd>
            <dt>Pad</dt>
            <dd>{launch.padName}</dd>
            <dt>Orbit</dt>
            <dd>{launch.orbitName ? <GlossaryText text={launch.orbitName} /> : 'Not listed'}</dd>
            <dt>Status</dt>
            <dd>
              <GlossaryText text={launch.statusName} />
            </dd>
            {launch.boosterSerial ? (
              <>
                <dt>Booster</dt>
                <dd>
                  {launch.boosterSerial}
                  {launch.boosterFlights ? ` · flight ${launch.boosterFlights}` : ''}
                </dd>
              </>
            ) : null}
            {launch.landingLocation ? (
              <>
                <dt>Landing</dt>
                <dd>{launch.landingLocation}</dd>
              </>
            ) : null}
            {launch.probability != null ? (
              <>
                <dt>Odds</dt>
                <dd>{launch.probability}% listed</dd>
              </>
            ) : null}
          </dl>
          {launch.weatherConcerns ? (
            <p className="note">
              <GlossaryText text={launch.weatherConcerns} />
            </p>
          ) : null}
          {launch.landingDescription ? (
            <p className="note">
              <GlossaryText text={launch.landingDescription} />
            </p>
          ) : null}
          {reason ? <p>{`Reason: ${reason}`}</p> : null}
          {(launch.updates ?? []).length > 0 ? (
            <ul className="jobs">
              {(launch.updates ?? []).map((update) => (
                <li key={`${update.at ?? 'note'}-${update.text.slice(0, 24)}`}>
                  <p>
                    <GlossaryText text={update.text} />
                  </p>
                  {update.at ? (
                    <p className="meta">
                      <LocalTime iso={update.at} />
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="tickets" style={{ marginTop: '1rem' }}>
            {launch.webcastUrl ? (
              <a className="ticket" href={launch.webcastUrl}>
                Broadcast
              </a>
            ) : null}
            {launch.infoUrl ? (
              <a className="ticket" href={launch.infoUrl}>
                Official page
              </a>
            ) : null}
          </div>
        </aside>
      </div>
      {spots.length > 0 ? (
        <section>
          <h2>Viewing spots</h2>
          <p className="lede">Public places near this launch site.</p>
          <ul className="jobs">
            {spots.map((spot) => (
              <li key={spot.id}>
                <h3>{spot.name}</h3>
                <p>{spot.note}</p>
                <p className="meta">{spot.access === 'paid' ? 'Paid' : 'Free'}</p>
                <p className="meta">
                  <a href={spot.mapsUrl}>Directions</a>
                  {' · '}
                  <a href={spot.sourceUrl}>{spot.sourceTitle}</a>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {launch.timeline.length > 0 ? (
        <section>
          <h2>Calls on the clock</h2>
          <ol className="jobs">
            {launch.timeline.map((event) => (
              <li key={`${event.abbrev}-${event.offsetSec}`}>
                <h3>
                  <GlossaryText text={event.abbrev} />
                </h3>
                <p>
                  <GlossaryText text={event.description} />
                </p>
              </li>
            ))}
          </ol>
          <p className="note">
            <Link href="/glossary">All the space words</Link>
          </p>
        </section>
      ) : null}
      <CalendarLinks launch={launch} baseUrl={siteUrl()} />
    </main>
  )
}
