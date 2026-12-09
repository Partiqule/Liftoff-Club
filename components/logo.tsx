export function Logo() {
  return null
}

export function Wordmark() {
  return (
    // The lettering is a picture, not a font.
    // eslint-disable-next-line @next/next/no-img-element
    <img className="wordmark-art" src="/brand/wordmark.png" alt="Liftoff Club" />
  )
}
