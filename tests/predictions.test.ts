import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bearerOk } from '@/lib/prediction-auth'
import { postPredictions, type PredictionStore } from '@/lib/prediction-http'
import {
  PREDICTION_CATEGORIES,
  PREDICT_COPY,
  SCHEMA_VERSION,
  calibrationRows,
  cameTrueLine,
  gradePoints,
  guessWasRight,
  hitRate,
  kidQuestion,
  kidResultLine,
  outOfTen,
  parsePredictionLaunch,
  partlyRightLine,
  scienceBotLine,
  showCalibration,
  storePrediction,
  type PredictionLaunch,
  type StoredPrediction,
} from '@/lib/prediction-model'

function read(file: string): string {
  return readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
}

function item(overrides: Record<string, unknown> = {}) {
  return {
    text: 'The climb will be bright and steady.',
    confidence: 80,
    basis: { simple: 'The sky looks open.', detailed: 'Clouds stay thin through the climb.' },
    outcome: null,
    grade: null,
    note: null,
    ...overrides,
  }
}

function launch(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: SCHEMA_VERSION,
    name: 'Paper rocket sample',
    vehicle: 'Paper rocket',
    payload: 'Weather satellites',
    site: 'The coast',
    windowMT: '2099-01-01 5:36 PM MT',
    status: 'upcoming',
    predictions: [item(), item({ confidence: 70, text: 'The flame stays in view.' }), item({ confidence: 55, text: 'The landing is on a ship.' })],
    ...overrides,
  }
}

function memoryStore(): PredictionStore & { rows: StoredPrediction[] } {
  const rows: StoredPrediction[] = []
  return {
    rows,
    async list() {
      return rows
    },
    async save(record) {
      const next = rows.filter((row) => row.slug !== record.slug)
      next.push(record)
      rows.splice(0, rows.length, ...next)
    },
  }
}

describe('prediction schema', () => {
  it('accepts the current version and only the listed categories', () => {
    for (const category of PREDICTION_CATEGORIES) {
      const parsed = parsePredictionLaunch(launch({ predictions: [item({ category }), item(), item()] }))
      expect(parsed?.predictions[0]?.category).toBe(category)
    }
    expect(PREDICTION_CATEGORIES).toEqual(['ascent', 'staging', 'landing', 'orbit', 'weather', 'reentry', 'payload'])
    expect(parsePredictionLaunch(launch({ predictions: [item({ category: 'booster' }), item(), item()] }))).toBeNull()
    expect(parsePredictionLaunch(launch({ predictions: [item({ category: 'Ascent' }), item(), item()] }))).toBeNull()
    expect(parsePredictionLaunch(launch({ predictions: [item({ category: 're-entry' }), item(), item()] }))).toBeNull()
  })

  it('keeps required fields and rejects unknown keys', () => {
    const parsed = parsePredictionLaunch(launch())
    expect(parsed?.schemaVersion).toBe(1)
    expect(parsed?.predictions[0]?.category).toBeUndefined()
    expect(parsePredictionLaunch(launch({ extra: true }))).toBeNull()
    expect(parsePredictionLaunch({ ...launch(), schemaVersion: 2 })).toBeNull()
    const missing = launch()
    delete missing.schemaVersion
    expect(parsePredictionLaunch(missing)).toBeNull()
    expect(
      parsePredictionLaunch(
        launch({
          predictions: [item({ mood: 'bright' }), item(), item()],
        }),
      ),
    ).toBeNull()
  })

  it('accepts optional detail and a morning after review, and rejects a broken one', () => {
    const parsed = parsePredictionLaunch(
      launch({
        predictions: [
          item({
            category: 'ascent',
            keyNumbers: [{ label: 'Height', value: 100, unit: 'km' }],
            whatWouldChangeOurMind: { simple: 'Thick clouds would change the call.', detailed: 'A low cloud deck would make this less sure.' },
          }),
          item(),
          item(),
        ],
        review: {
          summary: { simple: 'The rocket climbed well.', detailed: 'The bright climb matched the call.' },
          timeline: [{ time: 'Liftoff', text: 'The climb was bright.' }],
          highlights: ['The clock held.'],
          surprises: ['The flame left view early.'],
          telemetryCheck: { simple: 'The public numbers match.', detailed: 'Speed and height agree with the climb.' },
          sources: ['https://example.com/launch-notes'],
        },
      }),
    )
    expect(parsed?.predictions[0]?.keyNumbers?.[0]).toEqual({ label: 'Height', value: '100', unit: 'km' })
    expect(parsed?.review?.highlights).toEqual(['The clock held.'])
    expect(
      parsePredictionLaunch(
        launch({
          predictions: [item({ keyNumbers: [{ label: 'Height', value: '100', unit: 'km', extra: true }] }), item(), item()],
        }),
      ),
    ).toBeNull()
    expect(parsePredictionLaunch(launch({ review: { summary: { simple: 'Hi', detailed: 'Hello' } } }))).toBeNull()
    const fixture = JSON.parse(read('tests/fixtures/predictions.json')) as unknown[]
    expect(fixture.map((row) => parsePredictionLaunch(row)?.name)).toEqual(['Paper rocket sample', 'Evening paper rocket'])
    expect(parsePredictionLaunch(fixture[1])?.review?.summary.simple).toMatch(/stages split on time/)
    expect(parsePredictionLaunch(fixture[0])?.predictions[0]?.kid?.question).toBe('Will the tower catch the rocket?')
    expect(parsePredictionLaunch(fixture[0])?.windowMT).not.toMatch(/209[89]/)
    expect(parsePredictionLaunch(launch({ predictions: [item({ kid: { question: 'Will it fly?', why: 'The sky is clear.', watchFor: 'A bright flame.', extra: true } }), item(), item()] }))).toBeNull()
    expect(kidQuestion({ ...item(), kid: undefined } as never)).toBe('The climb will be bright and steady.')
  })
})

describe('prediction grading', () => {
  it('counts a partial as half a hit', () => {
    expect(gradePoints('hit')).toBe(1)
    expect(gradePoints('partial')).toBe(0.5)
    expect(gradePoints('miss')).toBe(0)
    const rate = hitRate(['hit', 'hit', 'partial', 'miss', 'incomplete', null])
    expect(rate).toEqual({ graded: 4, points: 2.5, percent: 63, incomplete: 1 })
    expect(hitRate(['incomplete', 'incomplete'])).toEqual({ graded: 0, points: 0, percent: null, incomplete: 2 })
    expect(hitRate([null, null])).toEqual({ graded: 0, points: 0, percent: null, incomplete: 0 })
    const rows = calibrationRows([
      { confidence: 82, grade: 'hit' },
      { confidence: 78, grade: 'miss' },
      { confidence: 60, grade: 'partial' },
      { confidence: 90, grade: null },
      { confidence: 80, grade: 'incomplete' },
    ])
    expect(rows.find((row) => row.bucket === 80)).toEqual({ bucket: 80, graded: 2, points: 1 })
    expect(rows.some((row) => row.bucket === 90)).toBe(false)
    expect(PREDICT_COPY.calibrationLine).toBe('When we say 80%, it should come true about 8 times out of 10.')
    expect(guessWasRight('hit', 'yes')).toBe(true)
    expect(guessWasRight('miss', 'no')).toBe(true)
    expect(guessWasRight('partial', 'yes')).toBe(false)
    expect(guessWasRight('hit', null)).toBe(false)
    expect(guessWasRight('incomplete', 'yes')).toBe(false)
    expect(outOfTen(70)).toBe(7)
    expect(outOfTen(85)).toBe(9)
    expect(scienceBotLine(70)).toBe('Our science bot says 7 out of 10 yes.')
    expect(scienceBotLine(70)).not.toMatch(/%/)
    expect(kidResultLine('hit', 'yes')).toBe('You said yes. It happened!')
    expect(kidResultLine('miss', 'no')).toBe('You said no. Good call, it missed.')
    expect(cameTrueLine(3, 4)).toBe('3 of 4 came true.')
    expect(cameTrueLine(5, 8)).toBe('5 of 8 came true.')
    expect(partlyRightLine(1)).toBe('plus 1 partly right')
    expect(partlyRightLine(0)).toBeNull()
    expect(showCalibration(9)).toBe(false)
    expect(showCalibration(10)).toBe(true)
    const checked = parsePredictionLaunch(
      launch({
        predictions: [
          item({
            grade: 'incomplete',
            outcome: null,
            note: { simple: 'The public feed never posted this number.', detailed: 'No speed or height was published, so this call stays unchecked.' },
          }),
          item(),
          item(),
        ],
      }),
    )
    expect(checked?.predictions[0]?.grade).toBe('incomplete')
    expect(parsePredictionLaunch(launch({ predictions: [item({ grade: 'incomplete', outcome: null, note: null }), item(), item()] }))).toBeNull()
    expect(parsePredictionLaunch(launch({ predictions: [item({ grade: 'unknown' }), item(), item()] }))).toBeNull()
  })
})

describe('prediction endpoint', () => {
  const token = 'test-token-value'

  it('rejects a missing or wrong token and accepts the right one', async () => {
    const store = memoryStore()
    const body = JSON.stringify(launch())
    const missing = await postPredictions(new Request('https://example.com/api/predictions', { method: 'POST', body }), store, token)
    expect(missing.status).toBe(401)
    const wrong = await postPredictions(
      new Request('https://example.com/api/predictions', { method: 'POST', headers: { authorization: 'Bearer other-token' }, body }),
      store,
      token,
    )
    expect(wrong.status).toBe(401)
    const closed = await postPredictions(new Request('https://example.com/api/predictions', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body }), store, '')
    expect(closed.status).toBe(503)
    expect(bearerOk('Bearer test-token-value', token)).toBe(true)
    expect(bearerOk('Bearer test-token-valuE', token)).toBe(false)
    const saved = await postPredictions(
      new Request('https://example.com/api/predictions', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body }),
      store,
      token,
    )
    expect(saved.status).toBe(200)
    expect(store.rows).toHaveLength(1)
    const again = await postPredictions(
      new Request('https://example.com/api/predictions', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        body: JSON.stringify(launch({ status: 'holding' })),
      }),
      store,
      token,
    )
    expect(again.status).toBe(200)
    expect(store.rows).toHaveLength(1)
    expect(store.rows[0]?.status).toBe('holding')
    const slug = storePrediction(parsePredictionLaunch(launch()) as PredictionLaunch).slug
    expect(store.rows[0]?.slug).toBe(slug)
  })

  it('rejects a bad category and a huge body', async () => {
    const store = memoryStore()
    const bad = await postPredictions(
      new Request('https://example.com/api/predictions', {
        method: 'POST',
        headers: { authorization: 'Bearer test-token-value' },
        body: JSON.stringify(launch({ predictions: [item({ category: 'booster' }), item(), item()] })),
      }),
      store,
      token,
    )
    expect(bad.status).toBe(400)
    const huge = await postPredictions(
      new Request('https://example.com/api/predictions', {
        method: 'POST',
        headers: { authorization: 'Bearer test-token-value', 'content-length': '90000' },
        body: '{}',
      }),
      store,
      token,
    )
    expect(huge.status).toBe(413)
    expect(store.rows).toHaveLength(0)
  })
})

describe('prediction copy', () => {
  it('keeps the page words free of dashes, walk, and company names', () => {
    const lines = Object.values(PREDICT_COPY)
    for (const line of lines) {
      expect(line.toLowerCase()).not.toContain('walk')
      expect(line).not.toMatch(/[—–−-]/)
      expect(line).not.toMatch(/spacex|nasa|ula|boeing/i)
    }
    const section = read('components/predictions-section.tsx')
    const review = read('components/launch-review.tsx')
    const css = read('app/globals.css')
    expect(section).not.toContain('dangerouslySetInnerHTML')
    expect(review).not.toContain('dangerouslySetInnerHTML')
    expect(css).not.toMatch(/\.predict-card \{[^}]*border:/)
    expect(css).not.toMatch(/\.predict-card \{[^}]*box-shadow:/)
    expect(css).not.toMatch(/\.predict-section \{[^}]*outline:/)
  })
})
