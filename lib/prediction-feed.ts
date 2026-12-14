import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { listStoredPredictions } from '@/lib/prediction-store'
import { parsePredictionLaunch, predictionMatchesLaunch, storePrediction, type StoredPrediction } from '@/lib/prediction-model'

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
