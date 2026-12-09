import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { CUT } from '@/lib/cut-paper'
import { loadShareFonts } from '@/lib/share-fonts'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Liftoff Club. Look up together.'

export default async function renderShareImage() {
  const [mark, fonts] = await Promise.all([
    readFile(path.join(process.cwd(), 'public/brand/wordmark-cream.png')),
    loadShareFonts(),
  ])
  const src = `data:image/png;base64,${mark.toString('base64')}`
  const loaded = [
    fonts.luckiest ? { name: 'Luckiest Guy', data: fonts.luckiest, weight: 400 as const, style: 'normal' as const } : null,
    fonts.nunito ? { name: 'Nunito', data: fonts.nunito, weight: 400 as const, style: 'normal' as const } : null,
  ].filter((font) => font !== null)
  const image = (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        background: CUT.teal,
        color: CUT.cream,
        padding: '72px',
        gap: '56px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={980} height={116} alt="Liftoff Club" />
        <div style={{ display: 'flex', fontFamily: 'Nunito', fontSize: 36, color: CUT.cream, marginTop: 28 }}>Look up together</div>
        <div style={{ display: 'flex', fontFamily: 'Nunito', fontSize: 28, color: CUT.cream, marginTop: 12 }}>Launches and the night sky.</div>
      </div>
    </div>
  )
  async function paint(fonts: typeof loaded) {
    const response = new ImageResponse(image, fonts.length > 0 ? { ...size, fonts } : size)
    const bytes = await response.arrayBuffer()
    return new Response(bytes, { headers: { 'Content-Type': 'image/png' } })
  }
  try {
    if (loaded.length > 0) return await paint(loaded)
  } catch {
    // A bad font file must not stop the build. The picture still renders.
  }
  return paint([])
}
