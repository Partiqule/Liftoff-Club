import { parsePredictionLaunch, storePrediction, type StoredPrediction } from '@/lib/prediction-model'

const KEY = 'predictions:v1'
const MAX_ROWS = 400

export class PredictionStoreDown extends Error {
  constructor() {
    super('Predictions storage is not ready')
  }
}

type RedisEnv = { url: string; token: string }

export function predictionRedisEnv(env: Record<string, string | undefined> = process.env): RedisEnv | null {
  const url = (env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || '').trim()
  const token = (env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN || '').trim()
  if (!url || !token) return null
  return { url, token }
}

async function command<T>(args: (string | number)[], env: RedisEnv): Promise<T | null> {
  const response = await fetch(env.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    cache: 'no-store',
  })
  if (!response.ok) throw new PredictionStoreDown()
  const payload = (await response.json()) as { result?: T }
  return payload.result ?? null
}

function readRows(raw: string | null): StoredPrediction[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const rows: StoredPrediction[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const row = item as Partial<StoredPrediction> & Record<string, unknown>
      const { slug, date, ...partner } = row
      const launch = parsePredictionLaunch(partner)
      if (!launch) continue
      const stored = storePrediction(launch)
      if (slug !== stored.slug || date !== stored.date) continue
      rows.push(stored)
    }
    return rows
  } catch {
    return []
  }
}

export async function listStoredPredictions(): Promise<StoredPrediction[]> {
  const env = predictionRedisEnv()
  if (!env) return []
  try {
    const raw = await command<string>(['GET', KEY], env)
    return readRows(raw)
  } catch {
    return []
  }
}

export async function saveStoredPrediction(record: StoredPrediction): Promise<void> {
  const env = predictionRedisEnv()
  if (!env) throw new PredictionStoreDown()
  const current = readRows(await command<string>(['GET', KEY], env))
  const next = [record, ...current.filter((row) => row.slug !== record.slug)]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.name.localeCompare(b.name)))
    .slice(0, MAX_ROWS)
  await command(['SET', KEY, JSON.stringify(next)], env)
}
