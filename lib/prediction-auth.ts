import { createHash, timingSafeEqual } from 'node:crypto'

/** Compare a bearer token without leaking the secret through an early length check. */
export function bearerOk(header: string | null, expected: string | undefined): boolean {
  const token = (expected ?? '').trim()
  if (!token || !header) return false
  const match = /^Bearer\s+(\S+)\s*$/.exec(header)
  if (!match) return false
  const given = createHash('sha256').update(match[1]).digest()
  const wanted = createHash('sha256').update(token).digest()
  return timingSafeEqual(given, wanted)
}
