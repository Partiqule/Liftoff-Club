import { readFileSync } from 'node:fs'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { WatchCard } from '@/components/watch-card'
import { contrast } from '@/lib/cut-paper'
import {
  launchPreviewDate,
  parseLaunchPreview,
  pickLaunchPreview,
  previewDir,
  previewForLaunchIn,
  previewKidCopy,
  readPreviewFile,
  sourceHost,
} from '@/lib/launch-preview'

const fixturePath = path.join(process.cwd(), 'tests', 'fixtures', 'watch-preview.json')

function read(file: string): string {
  return readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
}

describe('launch preview files', () => {
  it('reads the test fixture and keeps it out of the live folder', async () => {
    const preview = await readPreviewFile(fixturePath)
    expect(preview?.headline).toBe('A bright climb you can follow')
    expect(preview?.watchFor).toHaveLength(3)
    expect(preview?.funNumber.text).toBe('The rocket is taller than twenty stories.')
    expect(preview?.sources).toEqual(['https://example.com/launch-notes'])
    const kid = previewKidCopy(preview!)
    expect(kid.toLowerCase()).not.toContain('walk')
    expect(kid).not.toMatch(/[—–−-]/)
    expect(kid).not.toMatch(/spacex|nasa|ula|boeing|blue origin/i)
    const live = await readdir(previewDir())
    expect(live.filter((name) => name.endsWith('.json'))).toEqual([])
    const raw = await readFile(fixturePath, 'utf8')
    expect(raw).toContain('fixture-watch-preview')
  })

  it('matches a launch id, or the name plus the UTC date', () => {
    const preview = parseLaunchPreview({
      id: 'abc',
      name: 'Paper Rocket',
      date: '2026-12-20',
      headline: 'A bright climb',
      watchFor: [{ time: 'Liftoff', text: 'A bright flame.' }],
      whyItMatters: 'It carries satellites.',
      funNumber: { text: 'Taller than twenty stories.', source: 'Fact sheet' },
      sources: ['https://example.com/notes'],
    })
    expect(preview).not.toBeNull()
    const launch = { id: 'abc', name: 'Paper Rocket!', net: '2026-12-20T05:00:00Z' }
    expect(launchPreviewDate(launch.net)).toBe('2026-12-20')
    expect(pickLaunchPreview(launch, [{ fileName: 'paper.json', preview: preview! }])?.headline).toBe('A bright climb')
    expect(pickLaunchPreview({ ...launch, id: 'other' }, [{ fileName: 'paper.json', preview: preview! }])?.headline).toBe('A bright climb')
    expect(pickLaunchPreview({ ...launch, id: 'other', name: 'Other rocket' }, [{ fileName: 'paper.json', preview: preview! }])).toBeNull()
    expect(pickLaunchPreview({ ...launch, id: 'other', net: '2026-12-21T05:00:00Z' }, [{ fileName: 'paper.json', preview: preview! }])).toBeNull()
    expect(pickLaunchPreview({ id: 'zz', name: 'Nope', net: null }, [{ fileName: 'zz.json', preview: preview! }])).toBe(preview)
  })

  it('drops a file whose kid copy has a dash or the word walk', () => {
    const base = {
      headline: 'A bright climb',
      watchFor: [{ time: 'Liftoff', text: 'A bright flame.' }],
      whyItMatters: 'It carries satellites.',
      funNumber: { text: 'Taller than twenty stories.', source: 'Fact sheet' },
      sources: ['https://example.com/notes'],
    }
    expect(parseLaunchPreview({ ...base, headline: 'A T-minus climb' })).toBeNull()
    expect(parseLaunchPreview({ ...base, whyItMatters: 'Take a walk outside.' })).toBeNull()
    expect(parseLaunchPreview({ ...base, watchFor: [] })).toBeNull()
    expect(parseLaunchPreview({ ...base, sources: ['not a url'] })).toBeNull()
  })

  it('loads a matching file from a folder and ignores the rest', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'previews-'))
    try {
      await writeFile(
        path.join(dir, 'sample.json'),
        JSON.stringify({
          name: 'Paper rocket sample',
          date: '2099-01-01',
          headline: 'A bright climb you can follow',
          watchFor: [{ time: 'Liftoff', text: 'A bright flame.' }],
          whyItMatters: 'It carries satellites.',
          funNumber: { text: 'Taller than twenty stories.', source: 'Fact sheet' },
          sources: ['https://example.com/notes'],
        }),
      )
      await writeFile(path.join(dir, 'notes.txt'), 'skip me')
      const hit = await previewForLaunchIn({ id: 'none', name: 'Paper rocket sample', net: '2099-01-01T12:00:00Z' }, dir)
      expect(hit?.headline).toBe('A bright climb you can follow')
      expect(await previewForLaunchIn({ id: 'none', name: 'Other', net: '2099-01-01T12:00:00Z' }, dir)).toBeNull()
      expect(await previewForLaunchIn({ id: 'none', name: 'Paper rocket sample', net: '2099-01-01T12:00:00Z' }, path.join(dir, 'missing'))).toBeNull()
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('renders the card without lines and keeps sources out of the kid lines', () => {
    const page = read('app/launches/[id]/page.tsx')
    const css = read('app/globals.css')
    expect(page).toContain('previewForLaunch')
    expect(page).toContain('WatchCard')
    expect(page).toContain("query.watch === 'fixture'")
    expect(css).toContain('.watch-card')
    expect(css).not.toMatch(/\.watch-card \{[^}]*border:/)
    expect(css).not.toMatch(/\.watch-card \{[^}]*box-shadow:/)
    expect(css).not.toMatch(/\.watch-card \{[^}]*outline:/)
    expect(contrast('#173f4f', '#f3e9d2')).toBeGreaterThanOrEqual(4.5)
    expect(sourceHost('https://www.example.com/launch-notes')).toBe('example.com')
    expect(WatchCard).toBeTypeOf('function')
  })
})
