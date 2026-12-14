'use client'

import { useState } from 'react'
import {
  PREDICT_COPY,
  cameTrueLine,
  gradeLabel,
  scoreCount,
  type LaunchReview,
  type PredictionItem,
} from '@/lib/prediction-model'

function sourceHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return 'Notes'
  }
}

export function LaunchReviewCard({ review, predictions }: { review?: LaunchReview; predictions: PredictionItem[] }) {
  const [open, setOpen] = useState(false)
  const score = scoreCount(predictions.map((item) => item.grade))
  const graded = predictions.filter((item) => item.grade)
  return (
    <section id="launch-review" className="predict-section" aria-label={PREDICT_COPY.review}>
      <p className="kicker">{PREDICT_COPY.review}</p>
      {score.graded > 0 ? <p className="predict-rate">{cameTrueLine(score.hits, score.graded)}</p> : null}
      {review ? <p className="predict-text">{review.summary.simple}</p> : null}
      <div className="predict-list">
        {graded.map((item) => (
          <p className="predict-line" key={item.text}>
            {item.text.endsWith('.') ? item.text : `${item.text}.`} {gradeLabel(item.grade!)}
            {item.note ? `. ${item.note.simple}` : '.'}
          </p>
        ))}
      </div>
      {review ? (
        <button className="predict-more" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {PREDICT_COPY.more}
        </button>
      ) : null}
      {open && review ? (
        <div className="predict-detail">
          <p>{review.summary.detailed}</p>
          {review.timeline.map((beat) => (
            <p key={`${beat.time}-${beat.text}`}>
              <span className="watch-time">{beat.time}</span>
              {beat.text}
            </p>
          ))}
          {review.highlights.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {review.surprises.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p>{review.telemetryCheck.simple}</p>
          <p>{review.telemetryCheck.detailed}</p>
          {graded.map((item) =>
            item.note ? (
              <p key={`${item.text}-note`}>
                {gradeLabel(item.grade!)}. {item.note.detailed}
              </p>
            ) : null,
          )}
          {review.sources.length > 0 ? (
            <p className="watch-sources">
              {review.sources.map((url) => (
                <a key={url} href={url}>
                  {sourceHost(url)}
                </a>
              ))}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
