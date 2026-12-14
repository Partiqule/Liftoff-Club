'use client'

import { useState } from 'react'
import { PREDICT_COPY, type LaunchReview } from '@/lib/prediction-model'

function sourceHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return 'Notes'
  }
}

export function LaunchReviewCard({ review }: { review: LaunchReview }) {
  const [open, setOpen] = useState(false)
  return (
    <section id="launch-review" className="predict-section" aria-label={PREDICT_COPY.review}>
      <h2>{PREDICT_COPY.review}</h2>
      <p className="predict-text">{review.summary.simple}</p>
      {review.highlights.length > 0 ? (
        <div className="predict-list">
          {review.highlights.map((line) => (
            <p className="predict-simple" key={line}>
              {line}
            </p>
          ))}
        </div>
      ) : null}
      <button className="predict-more" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {PREDICT_COPY.more}
      </button>
      {open ? (
        <div className="predict-detail">
          <p>{review.summary.detailed}</p>
          {review.timeline.map((beat) => (
            <p key={`${beat.time}-${beat.text}`}>
              <span className="watch-time">{beat.time}</span>
              {beat.text}
            </p>
          ))}
          {review.surprises.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p>{review.telemetryCheck.simple}</p>
          <p>{review.telemetryCheck.detailed}</p>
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
