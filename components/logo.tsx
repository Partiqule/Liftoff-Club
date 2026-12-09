import Image from 'next/image'

export function Logo() {
  return null
}

export function Wordmark() {
  return <Image className="wordmark-art" src="/brand/wordmark.webp" alt="Liftoff Club" width={1281} height={131} />
}
