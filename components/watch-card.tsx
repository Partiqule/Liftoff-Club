import { sourceHost, type LaunchPreview } from '@/lib/launch-preview'

export function WatchCard({ preview }: { preview: LaunchPreview }) {
  return (
    <section className="watch-card" aria-label="What to watch for">
      <h2>What to watch for</h2>
      <p className="watch-headline">{preview.headline}</p>
      <div className="watch-beats">
        {preview.watchFor.map((beat) => (
          <p key={`${beat.time}-${beat.text}`}>
            <span className="watch-time">{beat.time}</span>
            {beat.text}
          </p>
        ))}
      </div>
      <p className="watch-why">{preview.whyItMatters}</p>
      <p className="watch-fun">{preview.funNumber.text}</p>
      <p className="watch-sources">
        <span>{preview.funNumber.source}</span>
        {preview.sources.map((url) => (
          <a key={url} href={url}>
            {sourceHost(url)}
          </a>
        ))}
      </p>
    </section>
  )
}
