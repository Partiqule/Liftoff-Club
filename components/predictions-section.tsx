'use client'

import { useEffect, useState } from 'react'
import { useClub } from '@/components/club-provider'
import {
  GUESSES_KEY,
  PREDICT_COPY,
  categoryLabel,
  gradeLabel,
  guessId,
  guessWasRight,
  parseGuesses,
  sureLine,
  type KidGuess,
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

export function PredictionsSection({ record }: { record: StoredPrediction }) {
  const { settings } = useClub()
  const [kid, setKid] = useState(settings.kidsMode)
  const [open, setOpen] = useState<number | null>(null)
  const [guesses, setGuesses] = useState<Record<string, KidGuess>>({})

  useEffect(() => {
    setGuesses(readGuesses())
    setKid(settings.kidsMode)
  }, [settings.kidsMode])

  function choose(index: number, guess: KidGuess) {
    const id = guessId(record.slug, index)
    writeGuess(id, guess)
    setGuesses((current) => ({ ...current, [id]: guess }))
  }

  return (
    <section className="predict-section" aria-label={PREDICT_COPY.title}>
      <div className="predict-head">
        <h2>{PREDICT_COPY.title}</h2>
        <button className="predict-kid" type="button" aria-pressed={kid} onClick={() => setKid((value) => !value)}>
          {PREDICT_COPY.kid}
        </button>
      </div>
      <div className="predict-list">
        {record.predictions.map((item, index) => {
          const id = guessId(record.slug, index)
          const guess = guesses[id] ?? null
          const incomplete = item.grade === 'incomplete'
          const openFlight = item.grade == null
          const graded = item.grade != null && !incomplete
          const right = guessWasRight(item.grade, guess)
          const showing = open === index
          return (
            <article className="predict-card" key={`${record.slug}-${index}`}>
              <p className="predict-text">{item.text}</p>
              <p className="predict-sure">{sureLine(item.confidence)}</p>
              <p className="predict-simple">{item.basis.simple}</p>
              {incomplete ? (
                <p className="predict-grade">
                  <span>{PREDICT_COPY.notEnough}</span>
                </p>
              ) : null}
              {incomplete && item.note ? <p className="predict-simple">{item.note.simple}</p> : null}
              {graded ? (
                <p className="predict-grade">
                  <span>{gradeLabel(item.grade!)}</span>
                  {item.note ? <span>{item.note.simple}</span> : null}
                </p>
              ) : null}
              {graded && guess ? <p className="predict-guess">{guess === 'yes' ? PREDICT_COPY.saidYes : PREDICT_COPY.saidNo}</p> : null}
              {right ? <p className="predict-right">{PREDICT_COPY.right}</p> : null}
              {kid && openFlight ? (
                <div className="predict-votes">
                  <button type="button" aria-pressed={guess === 'yes'} onClick={() => choose(index, 'yes')}>
                    {PREDICT_COPY.yes}
                  </button>
                  <button type="button" aria-pressed={guess === 'no'} onClick={() => choose(index, 'no')}>
                    {PREDICT_COPY.no}
                  </button>
                </div>
              ) : null}
              {!kid || incomplete ? (
                <>
                  <button className="predict-more" type="button" aria-expanded={showing} onClick={() => setOpen(showing ? null : index)}>
                    {PREDICT_COPY.more}
                  </button>
                  {showing ? (
                    <div className="predict-detail">
                      <p>{incomplete && item.note ? item.note.detailed : graded && item.note ? item.note.detailed : item.basis.detailed}</p>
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
                  ) : null}
                </>
              ) : null}
            </article>
          )
        })}
      </div>
    </section>
  )
}
