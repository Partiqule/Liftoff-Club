export function Logo() {
  return null
}

export function Wordmark() {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="wordmark-art wordmark-day" src="/brand/wordmark-navy.png" alt="Liftoff Club" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="wordmark-art wordmark-night" src="/brand/wordmark.png" alt="" />
    </>
  )
}
