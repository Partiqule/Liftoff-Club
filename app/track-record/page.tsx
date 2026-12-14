import type { Metadata } from 'next'
import Link from 'next/link'
import { ensureCalibrationSample, readPredictionFixture } from '@/lib/prediction-feed'
import { getLaunches } from '@/lib/launches'
import {
  PREDICT_COPY,
  cameTrueLine,
  partlyRightLine,
  predictionMatchesLaunch,
  scoreCount,
  showCalibration,
  type StoredPrediction,
} from '@/lib/prediction-model'
import { listStoredPredictions } from '@/lib/prediction-store'

export const metadata: Metadata = {
  title: 'Track record',
  description: 'How often the launch predictions came true. Partly right counts as half.',
}

export const dynamic = 'force-dynamic'

export default async function TrackRecordPage({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const query = await searchParams
  const sample = query.sample === '1' || query.sample === 'cal'
  let rows = sample ? await readPredictionFixture() : await listStoredPredictions()
  if (query.sample === 'cal') rows = ensureCalibrationSample(rows)
  const board = await getLaunches()
  const sampleHref = board.launches[0] ? `/launches/${board.launches[0].id}?predict=graded#launch-review` : null
  const reviewHref = (row: StoredPrediction): string | null => {
    if (!row.predictions.some((item) => item.grade)) return null
    if (sample) return sampleHref
    const match = board.launches.find((launch) => predictionMatchesLaunch(row, launch))
    return match ? `/launches/${match.id}#launch-review` : null
  }
  const counts = scoreCount(rows.flatMap((row) => row.predictions.map((item) => item.grade)))
  const partly = partlyRightLine(counts.partials)
  const past = rows
    .filter((row) => row.predictions.some((item) => item.grade))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.name.localeCompare(b.name)))

  return (
    <main id="content" className="wrap page">
      <h1>{PREDICT_COPY.track}</h1>
      {counts.graded === 0 ? (
        <p className="lede">{PREDICT_COPY.none}</p>
      ) : (
        <>
          <p className="predict-rate">{cameTrueLine(counts.hits, counts.graded)}</p>
          {partly ? <p className="lede">{partly}</p> : null}
        </>
      )}
      {showCalibration(counts.graded) ? (
        <section className="predict-cal" aria-label={PREDICT_COPY.calibration}>
          <h2>{PREDICT_COPY.calibration}</h2>
          <p>{PREDICT_COPY.calibrationLine}</p>
        </section>
      ) : null}
      {past.length > 0 ? (
        <section>
          <h2>{PREDICT_COPY.past}</h2>
          <div className="predict-list">
            {past.map((row) => {
              const score = scoreCount(row.predictions.map((item) => item.grade))
              const extra = partlyRightLine(score.partials)
              const href = reviewHref(row)
              return (
                <article className="predict-card" key={row.slug}>
                  <h3>{href ? <Link href={href}>{row.name}</Link> : row.name}</h3>
                  <p className="predict-simple">{cameTrueLine(score.hits, score.graded)}</p>
                  {extra ? <p className="predict-simple">{extra}</p> : null}
                </article>
              )
            })}
          </div>
        </section>
      ) : null}
      <p className="predict-rules">{PREDICT_COPY.rules}</p>
      <p className="note">
        <Link href="/launches">Launches</Link>
      </p>
    </main>
  )
}
