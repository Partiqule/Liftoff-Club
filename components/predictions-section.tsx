'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useClub } from '@/components/club-provider'
import {
  GUESSES_KEY,
  PREDICT_COPY,
  categoryLabel,
  guessId,
  kidQuestion,
  kidResultLine,
  parseGuesses,
  scienceBotLine,
  type KidGuess,
  type PredictionItem,
  type StoredPrediction,
} from '@/lib/prediction-model'

function readGuesses(): Record<string, KidGuess> {
  try {
    return parseGuesses(window.localStorage.getItem(GUESSES_KEY))
  } catch {
    return {}
  }
}

function writeGuess(id: string, guess: KidGuess) {
  try {
    const next = { ...readGuesses(), [id]: guess }
    window.localStorage.setItem(GUESSES_KEY, JSON.stringify(next))
  } catch {
    // A web view can refuse storage. The tap still shows for this visit.
  }
}

function AdultCards({ record }: { record: StoredPrediction }) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <section className="predict-section" aria-label={PREDICT_COPY.title}>
      <h2>{PREDICT_COPY.title}</h2>
      <div className="predict-list">
        {record.predictions.map((item, index) => {
          const showing = open === index
          return (
            <article className="predict-card" key={`${record.slug}-${index}`}>
              <p className="predict-text">{item.text}</p>
              <p className="predict-sure">
                <span>{Math.round(item.confidence)}%</span>
                <span className="predict-sure-word">{PREDICT_COPY.sure}</span>
              </p>
              <p className="predict-simple">{item.basis.simple}</p>
              <button className="predict-more" type="button" aria-expanded={showing} onClick={() => setOpen(showing ? null : index)}>
                {PREDICT_COPY.more}
              </button>
              {showing ? <Detail item={item} /> : null}
            </article>
          )
        })}
      </div>
    </section>
  )
}

function Detail({ item }: { item: PredictionItem }) {
  return (
    <div className="predict-detail">
      <p>{item.basis.detailed}</p>
      {item.category ? <p>{categoryLabel(item.category)}</p> : null}
      {item.keyNumbers && item.keyNumbers.length > 0 ? (
        <div>
          <p className="predict-kicker">{PREDICT_COPY.numbers}</p>
          {item.keyNumbers.map((number) => (
            <p key={`${number.label}-${number.value}-${number.unit}`}>
              {number.label} {number.value} {number.unit}
            </p>
          ))}
        </div>
      ) : null}
      {item.whatWouldChangeOurMind ? (
        <div>
          <p className="predict-kicker">{PREDICT_COPY.changeMind}</p>
          <p>{item.whatWouldChangeOurMind.simple}</p>
          <p>{item.whatWouldChangeOurMind.detailed}</p>
        </div>
      ) : null}
    </div>
  )
}

function KidDeck({ record }: { record: StoredPrediction }) {
  const [index, setIndex] = useState(0)
  const [guesses, setGuesses] = useState<Record<string, KidGuess>>({})
  const startX = useRef(0)
  const item = record.predictions[index]
  const id = item ? guessId(record.slug, index) : ''
  const guess = guesses[id] ?? null

  useEffect(() => {
    setGuesses(readGuesses())
  }, [])

  if (!item) return null
  const question = kidQuestion(item)
  const result = kidResultLine(item.grade, guess)

  function choose(next: KidGuess) {
    writeGuess(id, next)
    setGuesses((current) => ({ ...current, [id]: next }))
  }

  function swipe(event: PointerEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest('button')) return
    const delta = event.clientX - startX.current
    if (delta < -48 && index < record.predictions.length - 1) setIndex(index + 1)
    if (delta > 48 && index > 0) setIndex(index - 1)
  }

  return (
    <section
      className="kid-deck"
      aria-label={PREDICT_COPY.title}
      onPointerDown={(event) => {
        startX.current = event.clientX
      }}
      onPointerUp={swipe}
    >
      <p className="kid-count">
        {index + 1} of {record.predictions.length}
      </p>
      <h2 className="kid-question">{question}</h2>
      {!guess ? (
        <div className="kid-choice">
          <button className="kid-yes" type="button" onClick={() => choose('yes')}>
            {PREDICT_COPY.yes}
          </button>
          <button className="kid-no" type="button" onClick={() => choose('no')}>
            {PREDICT_COPY.no}
          </button>
        </div>
      ) : (
        <div className="kid-after">
          {result ? <p className="kid-result">{result}</p> : null}
          <p className="predict-simple">{scienceBotLine(item.confidence)}</p>
          <p className="predict-simple">{item.kid?.why ?? item.basis.simple}</p>
          {item.kid?.watchFor ? (
            <p className="predict-simple">
              {PREDICT_COPY.watchFor} {item.kid.watchFor}
            </p>
          ) : null}
          {index < record.predictions.length - 1 ? <p className="kid-swipe">{PREDICT_COPY.swipe}</p> : null}
        </div>
      )}
    </section>
  )
}

export function PredictionsSection({ record }: { record: StoredPrediction }) {
  const { settings } = useClub()
  const graded = record.predictions.some((item) => item.grade)
  if (settings.kidsMode) return <KidDeck record={record} />
  if (graded) return null
  return <AdultCards record={record} />
}
