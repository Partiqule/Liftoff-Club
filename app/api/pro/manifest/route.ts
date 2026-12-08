import { getLaunches } from '@/lib/launches'
import { manifestCsv } from '@/lib/pro/manifest-intel'

export async function GET() {
  const board = await getLaunches()
  return new Response(manifestCsv(board.launches), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="liftoff-club-pro-manifest.csv"',
      'Cache-Control': 'private, no-store',
    },
  })
}
