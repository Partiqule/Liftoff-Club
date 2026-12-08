import { readFile } from 'node:fs/promises'
import path from 'node:path'

export type ShareFonts = {
  jost: Buffer | null
  jostMedium: Buffer | null
}

const JOST_URL = 'https://github.com/indestructible-type/Jost/raw/master/fonts/ttf/Jost-400-Book.ttf'
const JOST_MEDIUM_URL = 'https://github.com/indestructible-type/Jost/raw/master/fonts/ttf/Jost-500-Medium.ttf'

async function readFirst(files: string[]): Promise<Buffer | null> {
  for (const file of files) {
    try {
      const data = await readFile(file)
      if (data.byteLength > 1000) return data
    } catch {
      // The next location may still have the file.
    }
  }
  return null
}

async function fetchFont(url: string): Promise<Buffer | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) return null
    const data = Buffer.from(await response.arrayBuffer())
    return data.byteLength > 1000 ? data : null
  } catch {
    return null
  }
}

/** Bundled Jost first, then the font package, then the upstream files. Never throws. */
export async function loadShareFonts(): Promise<ShareFonts> {
  const root = process.cwd()
  let jost = await readFirst([
    path.join(root, 'lib/fonts/Jost-Regular.woff'),
    path.join(root, 'node_modules/@fontsource/jost/files/jost-latin-400-normal.woff'),
  ])
  let jostMedium = await readFirst([
    path.join(root, 'lib/fonts/Jost-Medium.woff'),
    path.join(root, 'node_modules/@fontsource/jost/files/jost-latin-500-normal.woff'),
  ])
  if (!jost) jost = await fetchFont(JOST_URL)
  if (!jostMedium) jostMedium = await fetchFont(JOST_MEDIUM_URL)
  return { jost, jostMedium }
}
