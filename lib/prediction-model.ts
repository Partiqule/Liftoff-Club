export const SCHEMA_VERSION = 1
export const PREDICTION_GRADES = ['hit', 'partial', 'miss', 'incomplete'] as const
export const PREDICTION_CATEGORIES = ['ascent', 'staging', 'landing', 'orbit', 'weather', 'reentry', 'payload'] as const
export type PredictionGrade = (typeof PREDICTION_GRADES)[number]
export type PredictionCategory = (typeof PREDICTION_CATEGORIES)[number]
export type KidGuess = 'yes' | 'no'

export type PredictionBasis = { simple: string; detailed: string }

export type PredictionNote = { simple: string; detailed: string }

export type KeyNumber = { label: string; value: string; unit: string }

export type KidPrediction = { question: string; why: string; watchFor: string }

export type PredictionItem = {
  text: string
  confidence: number
  basis: PredictionBasis
  outcome: string | null
  grade: PredictionGrade | null
  note: PredictionNote | null
  category?: PredictionCategory
  keyNumbers?: KeyNumber[]
  whatWouldChangeOurMind?: PredictionBasis
  kid?: KidPrediction
}

export type LaunchReview = {
  summary: PredictionBasis
  timeline: { time: string; text: string }[]
  highlights: string[]
  surprises: string[]
  telemetryCheck: PredictionBasis
  sources: string[]
}

/** The physics partner payload. Required keys stay fixed. Optional keys are listed. */
export type PredictionLaunch = {
  schemaVersion: typeof SCHEMA_VERSION
  name: string
  vehicle: string
  payload: string
  site: string
  windowMT: string
  status: string
  predictions: PredictionItem[]
  review?: LaunchReview
}

export type StoredPrediction = PredictionLaunch & {
  slug: string
  date: string
}

export const PREDICT_COPY = {
  title: 'Predictions',
  more: 'More detail',
  yes: 'Yes',
  no: 'No',
  sure: 'sure',
  hit: 'Hit',
  partial: 'Partial',
  miss: 'Miss',
  notEnough: 'Not enough data',
  rules: 'Partly right counts as half. Predictions we could not check are not counted.',
  track: 'Track record',
  none: 'No graded predictions yet.',
  past: 'Past launches',
  review: 'Launch review',
  changeMind: 'What would change our mind',
  numbers: 'Key numbers',
  watchFor: 'Watch for:',
  calibration: 'Calibration',
  calibrationLine: 'When we say 80%, it should come true about 8 times out of 10.',
  swipe: 'Swipe for the next question',
} as const

const LAUNCH_REQUIRED = ['schemaVersion', 'name', 'vehicle', 'payload', 'site', 'windowMT', 'status', 'predictions'] as const
const LAUNCH_OPTIONAL = ['review'] as const
const ITEM_REQUIRED = ['text', 'confidence', 'basis', 'outcome', 'grade', 'note'] as const
const ITEM_OPTIONAL = ['category', 'keyNumbers', 'whatWouldChangeOurMind', 'kid'] as const
const KID_KEYS = ['question', 'why', 'watchFor'] as const
const PAIR_KEYS = ['simple', 'detailed'] as const
const REVIEW_KEYS = ['summary', 'timeline', 'highlights', 'surprises', 'telemetryCheck', 'sources'] as const
const BEAT_KEYS = ['time', 'text'] as const
const NUMBER_KEYS = ['label', 'value', 'unit'] as const
const MAX_SHORT = 280
const MAX_LONG = 1200
const DATE_IN_WINDOW = /\d{4}-\d{2}-\d{2}/

export const CALIBRATION_MIN = 10

export function outOfTen(confidence: number): number {
  return Math.min(10, Math.max(0, Math.round(confidence / 10)))
}

export function scienceBotLine(confidence: number): string {
  return `Our science bot says ${outOfTen(confidence)} out of 10 yes.`
}

export function kidQuestion(item: PredictionItem): string {
  return item.kid?.question ?? item.text
}

export function kidResultLine(grade: PredictionGrade | null, guess: KidGuess | null): string | null {
  if (!guess || !grade) return null
  if (grade === 'hit' && guess === 'yes') return 'You said yes. It happened!'
  if (grade === 'hit') return 'You said no. It happened!'
  if (grade === 'miss' && guess === 'no') return 'You said no. Good call, it missed.'
  if (grade === 'miss') return 'You said yes. It missed.'
  if (grade === 'partial' && guess === 'yes') return 'You said yes. It partly happened.'
  if (grade === 'partial') return 'You said no. It partly happened.'
  if (grade === 'incomplete') return 'Not enough data to check this one.'
  return null
}

export type ScoreCount = { hits: number; partials: number; misses: number; incomplete: number; graded: number }

export function scoreCount(grades: Array<PredictionGrade | null>): ScoreCount {
  const hits = grades.filter((grade) => grade === 'hit').length
  const partials = grades.filter((grade) => grade === 'partial').length
  const misses = grades.filter((grade) => grade === 'miss').length
  const incomplete = grades.filter((grade) => grade === 'incomplete').length
  return { hits, partials, misses, incomplete, graded: hits + partials + misses }
}

export function cameTrueLine(hits: number, graded: number): string {
  return `${hits} of ${graded} came true.`
}

export function partlyRightLine(partials: number): string | null {
  if (partials < 1) return null
  return partials === 1 ? 'plus 1 partly right' : `plus ${partials} partly right`
}

export function showCalibration(graded: number): boolean {
  return graded >= CALIBRATION_MIN
}

export type ScoredGrade = Exclude<PredictionGrade, 'incomplete'>

export function isScoredGrade(grade: PredictionGrade | null): grade is ScoredGrade {
  return grade === 'hit' || grade === 'partial' || grade === 'miss'
}

export function gradeLabel(grade: PredictionGrade): string {
  if (grade === 'hit') return PREDICT_COPY.hit
  if (grade === 'partial') return PREDICT_COPY.partial
  if (grade === 'incomplete') return PREDICT_COPY.notEnough
  return PREDICT_COPY.miss
}

export function categoryLabel(category: PredictionCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1)
}

export function gradePoints(grade: ScoredGrade): number {
  if (grade === 'hit') return 1
  if (grade === 'partial') return 0.5
  return 0
}

export function hitRate(grades: Array<PredictionGrade | null>): { graded: number; points: number; percent: number | null; incomplete: number } {
  const incomplete = grades.filter((grade) => grade === 'incomplete').length
  const graded = grades.filter(isScoredGrade)
  if (graded.length === 0) return { graded: 0, points: 0, percent: null, incomplete }
  const points = graded.reduce((sum, grade) => sum + gradePoints(grade), 0)
  return { graded: graded.length, points, percent: Math.round((points / graded.length) * 100), incomplete }
}

export function confidenceBucket(confidence: number): number {
  const rounded = Math.round(confidence / 10) * 10
  return Math.min(100, Math.max(0, rounded))
}

export type CalibrationRow = { bucket: number; graded: number; points: number }

export function calibrationRows(items: Array<{ confidence: number; grade: PredictionGrade | null }>): CalibrationRow[] {
  const buckets = new Map<number, CalibrationRow>()
  for (const item of items) {
    if (!isScoredGrade(item.grade)) continue
    const bucket = confidenceBucket(item.confidence)
    const row = buckets.get(bucket) ?? { bucket, graded: 0, points: 0 }
    row.graded += 1
    row.points += gradePoints(item.grade)
    buckets.set(bucket, row)
  }
  return [...buckets.values()].sort((a, b) => b.bucket - a.bucket)
}

export function calibrationLine(row: CalibrationRow): string {
  return `When we were ${row.bucket}% sure, ${trimPoints(row.points)} of ${row.graded} came true.`
}

export function trimPoints(points: number): string {
  return Number.isInteger(points) ? String(points) : String(points)
}

export function guessWasRight(grade: PredictionGrade | null, guess: KidGuess | null): boolean {
  if (!grade || !guess) return false
  return (grade === 'hit' && guess === 'yes') || (grade === 'miss' && guess === 'no')
}

export function normalizePredictionName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

export function windowDate(windowMT: string): string | null {
  const match = windowMT.match(DATE_IN_WINDOW)
  if (!match) return null
  const [year, month, day] = match[0].split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return match[0]
}

export function predictionSlug(name: string, date: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
  return `${base || 'launch'}-${date}`
}

/** Mountain Time calendar date for a launch clock, as YYYY-MM-DD. */
export function mountainDate(net: string | null): string | null {
  if (!net) return null
  const when = Date.parse(net)
  if (!Number.isFinite(when)) return null
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(when))
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value
  if (!year || !month || !day) return null
  return `${year}-${month}-${day}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

export function friendlyDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const name = MONTHS[(month || 1) - 1] ?? 'Jan'
  return `${name} ${day}, ${year}`
}

export function predictionMatchesLaunch(
  record: { name: string; date: string },
  launch: { name: string; net: string | null },
): boolean {
  return normalizePredictionName(record.name) === normalizePredictionName(launch.name) && record.date === mountainDate(launch.net)
}

function plainObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function exactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const got = Object.keys(value)
  return got.length === keys.length && keys.every((key) => Object.prototype.hasOwnProperty.call(value, key))
}

function allowedKeys(value: Record<string, unknown>, required: readonly string[], optional: readonly string[]): boolean {
  const got = Object.keys(value)
  if (!required.every((key) => got.includes(key))) return false
  return got.every((key) => required.includes(key) || optional.includes(key))
}

function shortText(value: unknown, max = MAX_SHORT): string | null {
  if (typeof value !== 'string') return null
  const text = value.replace(/\s+/g, ' ').trim()
  if (!text || text.length > max) return null
  return text
}

function pair(value: unknown): PredictionBasis | null {
  const row = plainObject(value)
  if (!row || !exactKeys(row, PAIR_KEYS)) return null
  const simple = shortText(row.simple)
  const detailed = shortText(row.detailed, MAX_LONG)
  if (!simple || !detailed) return null
  return { simple, detailed }
}

function plainValue(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return shortText(value, 40)
}

function httpUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return url.toString()
  } catch {
    return null
  }
}

function textList(value: unknown, maxItems: number): string[] | null {
  if (!Array.isArray(value) || value.length > maxItems) return null
  const lines: string[] = []
  for (const item of value) {
    const text = shortText(item)
    if (!text) return null
    lines.push(text)
  }
  return lines
}

function parseKeyNumbers(value: unknown): KeyNumber[] | null {
  if (!Array.isArray(value) || value.length > 6) return null
  const numbers: KeyNumber[] = []
  for (const item of value) {
    const row = plainObject(item)
    if (!row || !exactKeys(row, NUMBER_KEYS)) return null
    const label = shortText(row.label, 80)
    const number = plainValue(row.value)
    const unit = shortText(row.unit, 24)
    if (!label || !number || !unit) return null
    numbers.push({ label, value: number, unit })
  }
  return numbers
}

function parseReview(value: unknown): LaunchReview | null {
  const row = plainObject(value)
  if (!row || !exactKeys(row, REVIEW_KEYS)) return null
  const summary = pair(row.summary)
  const telemetryCheck = pair(row.telemetryCheck)
  const highlights = textList(row.highlights, 6)
  const surprises = textList(row.surprises, 6)
  if (!summary || !telemetryCheck || !highlights || !surprises) return null
  if (!Array.isArray(row.timeline) || row.timeline.length > 8) return null
  const timeline: { time: string; text: string }[] = []
  for (const beat of row.timeline) {
    const item = plainObject(beat)
    if (!item || !exactKeys(item, BEAT_KEYS)) return null
    const time = shortText(item.time, 40)
    const text = shortText(item.text)
    if (!time || !text) return null
    timeline.push({ time, text })
  }
  if (!Array.isArray(row.sources) || row.sources.length > 6) return null
  const sources: string[] = []
  for (const source of row.sources) {
    const url = httpUrl(source)
    if (!url) return null
    sources.push(url)
  }
  return { summary, timeline, highlights, surprises, telemetryCheck, sources }
}

function parseItem(value: unknown): PredictionItem | null {
  const row = plainObject(value)
  if (!row || !allowedKeys(row, ITEM_REQUIRED, ITEM_OPTIONAL)) return null
  const text = shortText(row.text)
  const basis = pair(row.basis)
  if (!text || !basis) return null
  if (typeof row.confidence !== 'number' || !Number.isFinite(row.confidence) || row.confidence < 0 || row.confidence > 100) return null
  const grade = row.grade === null ? null : PREDICTION_GRADES.find((item) => item === row.grade) ?? undefined
  if (grade === undefined) return null
  let outcome: string | null = null
  let note: PredictionNote | null = null
  if (grade === null) {
    if (row.outcome !== null || row.note !== null) return null
  } else if (grade === 'incomplete') {
    if (row.outcome !== null) {
      const parsedOutcome = shortText(row.outcome)
      if (!parsedOutcome) return null
      outcome = parsedOutcome
    }
    const parsedNote = pair(row.note)
    if (!parsedNote) return null
    note = parsedNote
  } else {
    const parsedOutcome = shortText(row.outcome)
    const parsedNote = pair(row.note)
    if (!parsedOutcome || !parsedNote) return null
    outcome = parsedOutcome
    note = parsedNote
  }
  const item: PredictionItem = { text, confidence: row.confidence, basis, outcome, grade, note }
  if ('category' in row) {
    const category = PREDICTION_CATEGORIES.find((name) => name === row.category)
    if (!category) return null
    item.category = category
  }
  if ('keyNumbers' in row) {
    const keyNumbers = parseKeyNumbers(row.keyNumbers)
    if (!keyNumbers) return null
    item.keyNumbers = keyNumbers
  }
  if ('whatWouldChangeOurMind' in row) {
    const mind = pair(row.whatWouldChangeOurMind)
    if (!mind) return null
    item.whatWouldChangeOurMind = mind
  }
  if ('kid' in row) {
    const kidRow = plainObject(row.kid)
    if (!kidRow || !exactKeys(kidRow, KID_KEYS)) return null
    const question = shortText(kidRow.question)
    const why = shortText(kidRow.why, MAX_LONG)
    const watchFor = shortText(kidRow.watchFor)
    if (!question || !why || !watchFor) return null
    item.kid = { question, why, watchFor }
  }
  return item
}

export function parsePredictionLaunch(raw: unknown): PredictionLaunch | null {
  const row = plainObject(raw)
  if (!row || !allowedKeys(row, LAUNCH_REQUIRED, LAUNCH_OPTIONAL)) return null
  if (row.schemaVersion !== SCHEMA_VERSION) return null
  const name = shortText(row.name, 160)
  const vehicle = shortText(row.vehicle, 160)
  const payload = shortText(row.payload, 200)
  const site = shortText(row.site, 160)
  const windowMT = shortText(row.windowMT, 80)
  const status = shortText(row.status, 40)
  const date = windowMT ? windowDate(windowMT) : null
  if (!name || !vehicle || !payload || !site || !windowMT || !status || !date) return null
  if (!Array.isArray(row.predictions) || row.predictions.length < 3 || row.predictions.length > 5) return null
  const predictions: PredictionItem[] = []
  for (const item of row.predictions) {
    const parsed = parseItem(item)
    if (!parsed) return null
    predictions.push(parsed)
  }
  const launch: PredictionLaunch = { schemaVersion: SCHEMA_VERSION, name, vehicle, payload, site, windowMT, status, predictions }
  if ('review' in row) {
    const review = parseReview(row.review)
    if (!review) return null
    launch.review = review
  }
  return launch
}

export function storePrediction(launch: PredictionLaunch): StoredPrediction {
  const date = windowDate(launch.windowMT)
  if (!date) throw new Error('Prediction is missing a window date')
  return { ...launch, date, slug: predictionSlug(launch.name, date) }
}

export const GUESSES_KEY = 'liftoff-club-prediction-guesses-v1'

export function guessId(slug: string, index: number): string {
  return `${slug}:${index}`
}

export function parseGuesses(raw: string | null): Record<string, KidGuess> {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const guesses: Record<string, KidGuess> = {}
    for (const [key, value] of Object.entries(parsed)) {
      if ((value === 'yes' || value === 'no') && key.length < 120) guesses[key] = value
    }
    return guesses
  } catch {
    return {}
  }
}
