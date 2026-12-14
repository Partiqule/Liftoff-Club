import { getPredictions, postPredictions } from '@/lib/prediction-http'

export const dynamic = 'force-dynamic'

export function GET() {
  return getPredictions()
}

export function POST(request: Request) {
  return postPredictions(request)
}
