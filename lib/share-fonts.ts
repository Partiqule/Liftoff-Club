import { readFile } from 'node:fs/promises'
import path from 'node:path'

export type ShareFonts = {
  luckiest: Buffer | null
  nunito: Buffer | null
}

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

/** Bundled display and reading faces. Never throws. */
export async function loadShareFonts(): Promise<ShareFonts> {
  const root = process.cwd()
  const luckiest = await readFirst([
    path.join(root, 'node_modules/@fontsource/luckiest-guy/files/luckiest-guy-latin-400-normal.woff'),
  ])
  const nunito = await readFirst([
    path.join(root, 'node_modules/@fontsource/nunito/files/nunito-latin-400-normal.woff'),
  ])
  return { luckiest, nunito }
}
