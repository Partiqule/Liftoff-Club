import Image from 'next/image'
import { heroArt } from '@/lib/hero-art'
import type { HeroSubject } from '@/lib/home-tonight'

/** The poster art is a picture. The words stay live HTML. */
export function CutPaperHero({ subject }: { subject: HeroSubject }) {
  const art = heroArt(subject)
  return (
    <div className="poster-art">
      <Image
        src={art.src}
        alt={art.label}
        width={art.width}
        height={art.height}
        sizes="(max-width: 390px) 390px, 780px"
        priority
        className="poster-img"
      />
      <Image className="poster-word" src="/brand/wordmark.webp" alt="Liftoff Club" width={1281} height={131} priority />
    </div>
  )
}
