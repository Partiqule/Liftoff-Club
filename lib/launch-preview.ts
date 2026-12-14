import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

export type WatchBeat = { time: string; text: string }

export type LaunchPreview = {
  id: string | null
  name: string | null
  date: string | null
  headline: string
  watchFor: WatchBeat[]
  whyItMatters: string
  funNumber: { text: string; source: string }
  sources: string[]
}

export type PreviewFile = { fileName: string; preview: LaunchPreview }

const DASH = /[—–−-]/
const DATE = /^\d{4}-\d{2}-\d{2}$/

export function previewDir(): string {
  return path.join(process.cwd(), 'content', 'previews')
}

export function normalizePreviewName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

/** UTC calendar date of the launch clock. Preview files use this same date. */
export function launchPreviewDate(net: string | null): string | null {
  if (!net) return null
  const when = Date.parse(net)
  if (!Number.isFinite(when)) return null
  return new Date(when).toISOString().slice(0, 10)
}

export function previewKidCopy(preview: LaunchPreview): string {
  return [preview.headline, ...preview.watchFor.flatMap((beat) => [beat.time, beat.text]), preview.whyItMatters, preview.funNumber.text].join('\n')
}

export function previewKidCopyOk(preview: LaunchPreview): boolean {
  const text = previewKidCopy(preview)
  return !DASH.test(text) && !text.toLowerCase().includes('walk')
}

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.replace(/\s+/g, ' ').trim()
  return text.length > 0 ? text : null
}

export function parseLaunchPreview(raw: unknown): LaunchPreview | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const headline = cleanText(row.headline)
  const whyItMatters = cleanText(row.whyItMatters)
  const fun = row.funNumber && typeof row.funNumber === 'object' ? (row.funNumber as Record<string, unknown>) : null
  const funText = fun ? cleanText(fun.text) : null
  const funSource = fun ? cleanText(fun.source) : null
  const beats = Array.isArray(row.watchFor) ? row.watchFor : null
  const sources = Array.isArray(row.sources) ? row.sources : null
  if (!headline || !whyItMatters || !funText || !funSource || !beats || !sources) return null
  if (beats.length < 1 || beats.length > 5) return null
  const watchFor: WatchBeat[] = []
  for (const beat of beats) {
    if (!beat || typeof beat !== 'object') return null
    const item = beat as Record<string, unknown>
    const time = cleanText(item.time)
    const text = cleanText(item.text)
    if (!time || !text) return null
    watchFor.push({ time, text })
  }
  const urls: string[] = []
  for (const source of sources) {
    if (typeof source !== 'string') return null
    try {
      const url = new URL(source)
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
      urls.push(url.toString())
    } catch {
      return null
    }
  }
  const id = cleanText(row.id)
  const name = cleanText(row.name)
  const date = typeof row.date === 'string' && DATE.test(row.date) ? row.date : null
  if (row.date != null && row.date !== '' && !date) return null
  const preview: LaunchPreview = {
    id,
    name,
    date,
    headline,
    watchFor,
    whyItMatters,
    funNumber: { text: funText, source: funSource },
    sources: urls,
  }
  if (!previewKidCopyOk(preview)) return null
  return preview
}

export function previewMatches(launch: { id: string; name: string; net: string | null }, preview: LaunchPreview): boolean {
  if (preview.id && preview.id === launch.id) return true
  if (!preview.name || !preview.date) return false
  return normalizePreviewName(preview.name) === normalizePreviewName(launch.name) && launchPreviewDate(launch.net) === preview.date
}

export function pickLaunchPreview(launch: { id: string; name: string; net: string | null }, files: PreviewFile[]): LaunchPreview | null {
  const byFile = files.find((file) => file.fileName.replace(/\.json$/i, '') === launch.id)
  if (byFile) return byFile.preview
  const byId = files.find((file) => file.preview.id === launch.id)
  if (byId) return byId.preview
  return files.find((file) => previewMatches(launch, file.preview))?.preview ?? null
}

export function sourceHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return 'Notes'
  }
}

export async function readPreviewFile(file: string): Promise<LaunchPreview | null> {
  try {
    return parseLaunchPreview(JSON.parse(await readFile(file, 'utf8')))
  } catch {
    return null
  }
}

async function filesIn(dir: string): Promise<PreviewFile[]> {
  let names: string[]
  try {
    names = (await readdir(/*turbopackIgnore: true*/ dir)).filter((name) => name.endsWith('.json'))
  } catch {
    return []
  }
  const files: PreviewFile[] = []
  for (const fileName of names) {
    const preview = await readPreviewFile(path.join(/*turbopackIgnore: true*/ dir, fileName))
    if (preview) files.push({ fileName, preview })
  }
  return files
}

export async function previewForLaunch(launch: { id: string; name: string; net: string | null }): Promise<LaunchPreview | null> {
  const files = await filesIn(path.join(process.cwd(), 'content', 'previews'))
  return pickLaunchPreview(launch, files)
}

/** Tests point this at a temporary folder. The live page always reads content/previews. */
export async function previewForLaunchIn(
  launch: { id: string; name: string; net: string | null },
  dir: string,
): Promise<LaunchPreview | null> {
  return pickLaunchPreview(launch, await filesIn(dir))
}
