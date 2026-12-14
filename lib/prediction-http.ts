import { bearerOk } from '@/lib/prediction-auth'
import { parsePredictionLaunch, storePrediction, type StoredPrediction } from '@/lib/prediction-model'
import { PredictionStoreDown, listStoredPredictions, saveStoredPrediction } from '@/lib/prediction-store'

export const PREDICTION_BODY_LIMIT = 48_000

export type PredictionStore = {
  list: () => Promise<StoredPrediction[]>
  save: (record: StoredPrediction) => Promise<void>
}

export const livePredictionStore: PredictionStore = {
  list: listStoredPredictions,
  save: saveStoredPrediction,
}

function json(body: unknown, status: number): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function getPredictions(store: PredictionStore = livePredictionStore): Promise<Response> {
  try {
    const launches = await store.list()
    return json({ launches }, 200)
  } catch {
    return json({ launches: [] }, 200)
  }
}

export async function postPredictions(
  request: Request,
  store: PredictionStore = livePredictionStore,
  expectedToken: string | undefined = process.env.PREDICTIONS_TOKEN,
): Promise<Response> {
  if (!(expectedToken ?? '').trim()) return json({ error: 'Predictions are not open yet.' }, 503)
  if (!bearerOk(request.headers.get('authorization'), expectedToken)) return json({ error: 'That token was not accepted.' }, 401)
  const declared = Number(request.headers.get('content-length') || 0)
  if (declared > PREDICTION_BODY_LIMIT) return json({ error: 'That prediction is too large.' }, 413)
  let text = ''
  try {
    text = await request.text()
  } catch {
    return json({ error: 'That prediction was not accepted.' }, 400)
  }
  if (text.length > PREDICTION_BODY_LIMIT) return json({ error: 'That prediction is too large.' }, 413)
  let raw: unknown
  try {
    raw = JSON.parse(text) as unknown
  } catch {
    return json({ error: 'That prediction was not accepted.' }, 400)
  }
  const launch = parsePredictionLaunch(raw)
  if (!launch) return json({ error: 'That prediction was not accepted.' }, 400)
  const record = storePrediction(launch)
  try {
    await store.save(record)
  } catch (error) {
    if (error instanceof PredictionStoreDown) return json({ error: 'Predictions are not open yet.' }, 503)
    return json({ error: 'Predictions are not open yet.' }, 503)
  }
  return json({ ok: true, slug: record.slug }, 200)
}
