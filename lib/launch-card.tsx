import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { CUT } from '@/lib/cut-paper'
import { loadShareFonts } from '@/lib/share-fonts'
import { formatLaunchWhen } from '@/lib/pro/time'

export const cardSize = { width: 1200, height: 630 }

export async function launchCard(launch: {
  name: string
  rocketName: string
  net: string | null
  precision: string | null
  statusName?: string | null
}) {
  const [mark, fonts] = await Promise.all([
    readFile(path.join(process.cwd(), 'public/brand/wordmark-navy.png')),
    loadShareFonts(),
  ])
  const src = `data:image/png;base64,${mark.toString('base64')}`
  const loaded = [
    fonts.luckiest ? { name: 'Luckiest Guy', data: fonts.luckiest, weight: 400 as const, style: 'normal' as const } : null,
    fonts.nunito ? { name: 'Nunito', data: fonts.nunito, weight: 400 as const, style: 'normal' as const } : null,
  ].filter((font) => font !== null)
  const when = formatLaunchWhen(launch.net, launch.precision, launch.statusName)
  const image = (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        background: CUT.cream,
        color: CUT.navy,
        padding: '72px',
        gap: '48px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '1040px' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={420} height={50} alt="Liftoff Club" />
        <div style={{ display: 'flex', fontFamily: 'Luckiest Guy', fontSize: 56, lineHeight: 1.05, marginTop: 16 }}>{launch.name}</div>
        <div style={{ display: 'flex', fontFamily: 'Nunito', fontSize: 32, marginTop: 18 }}>{launch.rocketName}</div>
        <div style={{ display: 'flex', fontSize: 32, marginTop: 12 }}>{when}</div>
      </div>
    </div>
  )
  const paint = (faces: typeof loaded) =>
    new ImageResponse(image, faces.length > 0 ? { ...cardSize, fonts: faces } : cardSize)
  try {
    if (loaded.length > 0) return paint(loaded)
  } catch {
    // A bad font file must not stop the card.
  }
  return paint([])
}
