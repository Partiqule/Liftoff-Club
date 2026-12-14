import type { Metadata } from 'next'
import Link from 'next/link'
import { readPredictionFixture } from '@/lib/prediction-feed'
import { getLaunches } from '@/lib/launches'
import {
  PREDICT_COPY,
  calibrationLine,
  calibrationRows,
  friendlyDate,
  gradeLabel,
  hitRate,
  predictionMatchesLaunch,
  trimPoints,
  type StoredPrediction,
} from '@/lib/prediction-model'
import { listStoredPredictions } from '@/lib/prediction-store'

export const metadata: Metadata = {
  title: 'Track record',
  description: 'How often the launch predictions came true. A partial counts as half a hit.',
}

export const dynamic = 'force-dynamic'

export default async function TrackRecordPage({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const query = await searchParams
  const sample = query.sample === '1'
  const [rows, board] = await Promise.all([sample ? readPredictionFixture() : listStoredPredictions(), getLaunches()])
  const sampleHref = board.launches[0] ? `/launches/${board.launches[0].id}?predict=graded#launch-review` : null
  const reviewHref = (row: StoredPrediction): string | null => {
    if (!row.review) return null
    if (sample) return sampleHref
    const match = board.launches.find((launch) => predictionMatchesLaunch(row, launch))
    return match ? `/launches/${match.id}#launch-review` : null
  }
  const graded = rows.flatMap((row) => row.predictions.map((item) => ({ confidence: item.confidence, grade: item.grade })))
  const rate = hitRate(graded.map((item) => item.grade))
  const buckets = calibrationRows(graded)
  const past = rows
    .filter((row) => row.predictions.some((item) => item.grade))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.name.localeCompare(b.name)))

  return (
    <main id="content" className="wrap page">
      <h1>{PREDICT_COPY.track}</h1>
      {rate.percent == null ? (
        <p className="lede">{PREDICT_COPY.none}</p>
      ) : (
        <>
          <p className="predict-rate">{rate.percent}% came true</p>
          <p className="lede">
            {trimPoints(rate.points)} of {rate.graded} graded predictions came true.
          </p>
        </>
      )}
      <p className="note">{PREDICT_COPY.half}</p>
      <p className="note">{PREDICT_COPY.unchecked}</p>
      {rate.incomplete > 0 ? (
        <p className="note">
          {rate.incomplete === 1 ? '1 prediction we could not check.' : `${rate.incomplete} predictions we could not check.`}
        </p>
      ) : null}
      {buckets.length > 0 ? (
        <section className="predict-cal" aria-label="How sure we were">
          {buckets.map((row) => (
            <p key={row.bucket}>{calibrationLine(row)}</p>
          ))}
        </section>
      ) : null}
      {past.length > 0 ? (
        <section>
          <h2>{PREDICT_COPY.past}</h2>
          <div className="predict-list">
            {past.map((row) => (
              <article className="predict-card" key={row.slug}>
                <h3>
                  {reviewHref(row) ? <Link href={reviewHref(row) as string}>{row.name}</Link> : row.name}
                </h3>
                <p className="predict-simple">{friendlyDate(row.date)}</p>
                <p className="predict-grade">
                  {row.predictions
                    .filter((item) => item.grade)
                    .map((item) => gradeLabel(item.grade!))
                    .join(', ')}
                </p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <p className="note">
        <Link href="/launches">Launches</Link>
      </p>
    </main>
  )
}
