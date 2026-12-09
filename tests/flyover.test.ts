import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { dueAlerts } from '@/lib/alerts'
import {
  FLYOVER_COPY,
  SIGHTING_CREDIT,
  childFirstName,
  flyoverAlert,
  homeFlyover,
  lookLine,
  plainClock,
  previewStation,
  sampleStation,
  sightingSpec,
  tonightStation,
} from '@/lib/flyover'
import { paintSighting, CARD_HEIGHT, CARD_WIDTH, type CardPaint } from '@/lib/sighting-card'
import { shareSightingImage, sightingFileName } from '@/lib/sighting-share'
import { defaultSettings } from '@/lib/settings'
import type { Place, SkyPass } from '@/lib/types'

const DENVER: Place = {
  label: 'Centennial, Colorado',
  lat: 39.58,
  lon: -104.88,
  timezone: 'America/Denver',
  source: 'search',
}

const LOCAL_FILES = [
  'lib/flyover.ts',
  'lib/sighting-card.ts',
  'lib/sighting-share.ts',
  'components/flyover-note.tsx',
  'components/sighting-screen.tsx',
  'components/home-live.tsx',
]

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
}

function assertPlain(text: string) {
  expect(text.toLowerCase()).not.toContain('walk')
  expect(text).not.toMatch(/[—–-]/)
  expect(text.toLowerCase()).not.toMatch(/spacex|boeing|northrop|rocket lab|blue origin|arianespace|\bnasa\b/)
}

function painted(spec: ReturnType<typeof sightingSpec>): string[] {
  const texts: string[] = []
  const ctx: CardPaint = {
    canvas: { width: 0, height: 0 },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    letterSpacing: '0px',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillRect() {},
    fillText(text: string) {
      texts.push(text)
    },
    measureText(text: string) {
      return { width: text.length * 18 }
    },
    beginPath() {},
    arc() {},
    stroke() {},
    createRadialGradient() {
      return { addColorStop() {} }
    },
  }
  paintSighting(ctx, spec, { display: 'Luckiest Guy', text: 'Nunito', label: 'Titan One' })
  return texts
}

describe('station flyover', () => {
  const { passes, now } = previewStation('coming')

  it('says when the station flies over, in the town zone, and where to look', () => {
    const flyover = tonightStation(passes, now, DENVER.timezone)
    expect(flyover?.phase).toBe('coming')
    expect(flyover?.showButton).toBe(false)
    expect(flyover?.clock).toContain('6:42')
    expect(flyover?.clock).not.toContain('1:42')
    expect(flyover?.clock).toBe(plainClock(passes[0].start, DENVER.timezone))
    expect(flyover?.line).toContain('flies over your house tonight')
    expect(flyover?.line).toContain('Go outside')
    expect(flyover?.line).toContain('Face west')
    expect(flyover?.line).toContain('about halfway up')
    expect(flyover?.line).toContain('toward south')
    expect(plainClock(passes[0].start, 'UTC')).toContain('1:42')
    assertPlain(flyover?.line ?? '')
    assertPlain(lookLine(passes[0]))
  })

  it('offers the card during the pass and after it', () => {
    const during = tonightStation(passes, previewStation('during').now, DENVER.timezone)
    const after = tonightStation(passes, previewStation('after').now, DENVER.timezone)
    expect(during?.phase).toBe('during')
    expect(during?.showButton).toBe(true)
    expect(during?.line).toContain('over your house now')
    expect(after?.phase).toBe('after')
    expect(after?.showButton).toBe(true)
    expect(after?.line).toContain('flew over your house at')
    expect(after?.line).toContain('6:42')
    assertPlain(during?.line ?? '')
    assertPlain(after?.line ?? '')
  })

  it('stays quiet with no town, a bright sky, or a pass on another night', () => {
    expect(homeFlyover(null, passes, now, true)).toBeNull()
    expect(homeFlyover(DENVER, passes, now, false)).toBeNull()
    const bright: SkyPass = { ...passes[0], sunElevationAtPeak: -3, grade: 'fair' }
    expect(tonightStation([bright], now, DENVER.timezone)).toBeNull()
    const later = sampleStation('2026-12-10T01:42:00Z', '2026-12-10T01:48:00Z')
    expect(tonightStation([later], Date.parse('2026-12-08T16:00:00Z'), DENVER.timezone)).toBeNull()
    const star = { ...passes[0], kind: 'starlink' as const, name: 'Starlink 1' }
    expect(tonightStation([star], now, DENVER.timezone)).toBeNull()
  })

  it('adds the flyover to the existing sky alerts and stays quiet at bedtime', () => {
    const pass = passes[0]
    const settings = {
      ...defaultSettings,
      quietStart: '21:00',
      quietEnd: '07:00',
      location: DENVER,
      notifications: { ...defaultSettings.notifications, enabled: true, includeSky: true, leadMinutes: 60 as const },
    }
    const due = dueAlerts({
      now: Date.parse('2026-12-09T01:12:00Z'),
      settings,
      briefs: [],
      passes: [pass],
      already: new Set(),
    })
    expect(due).toHaveLength(1)
    expect(due[0]?.title).toBe(FLYOVER_COPY.alertTitle)
    expect(due[0]?.body).toContain('6:42')
    expect(due[0]?.body).toContain('Go outside')
    expect(due[0]?.body).toContain('Face west')
    expect(due[0]?.url).toBe('/')
    expect(due[0]?.body).toBe(flyoverAlert(pass, DENVER.timezone).body)
    assertPlain(`${due[0]?.title} ${due[0]?.body}`)

    const bedtime = dueAlerts({
      now: Date.parse('2026-12-09T05:00:00Z'),
      settings,
      briefs: [],
      passes: [sampleStation('2026-12-09T05:30:00Z', '2026-12-09T05:36:00Z')],
      already: new Set(),
    })
    expect(bedtime).toHaveLength(0)

    const off = dueAlerts({
      now: Date.parse('2026-12-09T01:12:00Z'),
      settings: { ...settings, notifications: { ...settings.notifications, includeSky: false } },
      briefs: [],
      passes: [pass],
      already: new Set(),
    })
    expect(off).toHaveLength(0)
  })
})

describe('we saw it card', () => {
  it('paints the town, the time, and an optional first name', () => {
    const named = sightingSpec({
      town: 'Centennial, Colorado',
      iso: '2026-12-09T01:42:00Z',
      timeZone: 'America/Denver',
      firstName: 'Maya',
    })
    expect(named.title).toBe('Maya')
    expect(named.body).toEqual(['saw the space station', 'Centennial', 'December 8, 2026'])
    expect(named.time).toContain('6:42')
    expect(named.site).toBe('liftoffclub.app')
    expect(CARD_WIDTH).toBe(1080)
    expect(CARD_HEIGHT).toBe(1350)
    const lines = painted(named)
    const paintedText = lines.join('\n')
    expect(paintedText).toContain('Maya saw the space station')
    expect(paintedText).toContain('Centennial')
    expect(paintedText).not.toContain('family saw')
    expect(paintedText).not.toContain('Luckiest Guy')
    const plain = sightingSpec({ town: 'Centennial, Colorado', iso: '2026-12-09T01:42:00Z', timeZone: 'America/Denver', firstName: '   ' })
    expect(plain.title).toBe(FLYOVER_COPY.unnamed)
    expect(childFirstName('Mary-Jane')).toBe('MaryJane')
    for (const text of [...Object.values(FLYOVER_COPY), SIGHTING_CREDIT, ...named.body, named.title, named.time]) assertPlain(text)
  })

  it('keeps the child name on the device', async () => {
    const name = 'Quillon'
    const spec = sightingSpec({
      town: 'Boulder, Colorado',
      iso: '2026-12-09T01:42:00Z',
      timeZone: 'America/Denver',
      firstName: `${name} Rose`,
    })
    expect(spec.title).toBe(name)
    expect(spec.shareTitle).not.toContain(name)
    expect(spec.shareText).not.toContain(name)
    expect(spec.body.join(' ')).not.toContain(name)
    expect(spec.body.join(' ')).not.toContain('Rose')
    expect(painted(spec).join('\n')).toContain(name)

    const sent: string[] = []
    const fetchMock = vi.fn(async () => new Response('no'))
    vi.stubGlobal('fetch', fetchMock)
    const storage = { setItem: vi.fn((key: string, value: string) => sent.push(`store ${key} ${value}`)) }
    vi.stubGlobal('localStorage', storage)
    try {
      const result = await shareSightingImage(new File([name], sightingFileName(), { type: 'image/png' }), {
        native: false,
        canShareFiles: () => true,
        share: async (data) => {
          sent.push(`${data.title} ${data.text} ${data.files.map((file) => file.name).join(',')}`)
        },
        download: () => sent.push('download'),
      })
      expect(result).toBe('shared')
      expect(sent.join('\n')).toContain('wesawit.png')
      expect(sent.join('\n')).not.toContain(name)
      expect(sent.join('\n')).not.toContain('Rose')
      expect(fetchMock).not.toHaveBeenCalled()
      expect(storage.setItem).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }

    for (const file of LOCAL_FILES) {
      const source = read(file)
      expect(source.toLowerCase()).not.toContain('walk')
      expect(source).not.toMatch(/[—–]/)
      expect(source).not.toMatch(/\bfetch\s*\(/)
      expect(source).not.toContain('localStorage')
      expect(source).not.toContain('sessionStorage')
      expect(source).not.toContain('sendBeacon')
      expect(source).not.toContain('track(')
      expect(source).not.toMatch(/console\./)
    }
    const screen = read('components/sighting-screen.tsx')
    expect(screen).toContain('spellCheck={false}')
    expect(screen).toContain('autoCorrect="off"')
    expect(screen).toContain('shareSightingImage(file, browserShareHost())')
    expect(read('lib/sighting-share.ts')).not.toContain('firstName')
    expect(read('lib/sighting-card.ts')).not.toContain('shadowBlur')
    expect(read('lib/sighting-card.ts')).not.toContain('drawImage')
  })

  it('shares the image file and saves it when sharing is missing', async () => {
    const file = new File(['png'], sightingFileName(), { type: 'image/png' })
    const download = vi.fn()
    const shared = await shareSightingImage(file, {
      native: false,
      canShareFiles: () => true,
      share: async () => undefined,
      download,
    })
    expect(shared).toBe('shared')
    expect(download).not.toHaveBeenCalled()

    const saved = await shareSightingImage(file, {
      native: false,
      canShareFiles: () => false,
      share: async () => {
        throw new Error('missing')
      },
      download,
    })
    expect(saved).toBe('saved')
    expect(download).toHaveBeenCalledOnce()

    const cancelled = await shareSightingImage(file, {
      native: true,
      canShareFiles: () => true,
      share: async () => {
        throw Object.assign(new Error('closed'), { name: 'AbortError' })
      },
      download,
    })
    expect(cancelled).toBe('cancelled')

    const nativeShare = vi.fn(async () => true)
    const native = await shareSightingImage(file, {
      native: true,
      canShareFiles: () => false,
      share: async () => {
        throw new Error('web share refused the file')
      },
      download,
      nativeShare,
    })
    expect(native).toBe('shared')
    expect(nativeShare).toHaveBeenCalledOnce()
  })
})
