import { describe, expect, it } from 'vitest'
import { HISTORY } from '@/lib/history'

describe('history flights', () => {
  it('keeps a source on every flight and does not use the word walk', () => {
    const text = HISTORY.map((item) => `${item.kid} ${item.adult}`).join(' ').toLowerCase()
    expect(text).not.toContain('walk')
    expect(HISTORY.every((item) => item.sourceUrl.startsWith('https://'))).toBe(true)
    expect(HISTORY.some((item) => item.id === 'falcon-heavy-demo')).toBe(true)
  })
})
