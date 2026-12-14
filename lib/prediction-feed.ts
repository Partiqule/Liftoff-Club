import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { listStoredPredictions } from '@/lib/prediction-store'
import { isScoredGrade, parsePredictionLaunch, predictionMatchesLaunch, scoreCount, storePrediction, type StoredPrediction } from '@/lib/prediction-model'

export async function readPredictionFixture(): Promise<StoredPrediction[]> {
  try {
    const file = path.join(process.cwd(), 'tests', 'fixtures', 'predictions.json')
    const parsed = JSON.parse(await readFile(file, 'utf8')) as unknown
    if (!Array.isArray(parsed)) return []
    const rows: StoredPrediction[] = []
    for (const item of parsed) {
      const launch = parsePredictionLaunch(item)
      if (launch) rows.push(storePrediction(launch))
    }
    return rows
  } catch {
    return []
  }
}

/** Extra past flights so the calibration block can be shown. Same claims, not a second story. */
export function ensureCalibrationSample(rows: StoredPrediction[]): StoredPrediction[] {
  const source = rows.find((row) => row.predictions.some((item) => isScoredGrade(item.grade)))
  if (!source) return rows
  const scored = source.predictions.filter((item) => isScoredGrade(item.grade))
  const extras = [
    { name: 'Morning paper rocket', windowMT: '2026-11-18 6:10 AM MT' },
    { name: 'Dawn paper rocket', windowMT: '2026-11-04 6:10 AM MT' },
  ].map((extra) =>
    storePrediction({
      schemaVersion: source.schemaVersion,
      name: extra.name,
      vehicle: source.vehicle,
      payload: source.payload,
      site: source.site,
      windowMT: extra.windowMT,
      status: source.status,
      predictions: scored,
      review: source.review,
    }),
  )
  const next = [...rows, ...extras]
  const graded = scoreCount(next.flatMap((row) => row.predictions.map((item) => item.grade))).graded
  return graded >= 10 ? next : rows
}

export async function predictionForLaunch(
  launch: { name: string; net: string | null },
  sample: 'before' | 'graded' | null,
): Promise<StoredPrediction | null> {
  if (sample) {
    const rows = await readPredictionFixture()
    const wanted = sample === 'graded' ? rows.find((row) => row.predictions.some((item) => item.grade)) : rows.find((row) => row.predictions.every((item) => item.grade == null))
    return wanted ?? null
  }
  const rows = await listStoredPredictions()
  return rows.find((row) => predictionMatchesLaunch(row, launch)) ?? null
}
