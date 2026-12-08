'use client'

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="content" className="wrap page">
      <p className="kicker">Something stalled</p>
      <h1>This page did not load.</h1>
      <button className="btn" type="button" onClick={() => reset()}>
        Try again
      </button>
    </main>
  )
}
