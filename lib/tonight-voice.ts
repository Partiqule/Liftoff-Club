import type { SkyPass, SkyJudgement } from '@/lib/types'

export const NO_GOOD_PASS = 'No good pass tonight.'
export const SKY_TOO_BRIGHT = 'The sky is too bright.'

export type TonightVoices = {
  kid: string
  adult: string
}

/**
 * Kids mode and grown up mode share one call.
 * A bright sky is named in both. A clear sky is a go in both.
 */
export function tonightVoices(input: {
  pass: SkyPass | null
  brightSkipped: boolean
  direction: string | null
  clock: string | null
  sky: SkyJudgement | null
}): TonightVoices {
  if (!input.pass || !input.direction || !input.clock) {
    const line = input.brightSkipped ? `${NO_GOOD_PASS} ${SKY_TOO_BRIGHT}` : NO_GOOD_PASS
    return { kid: line, adult: line }
  }
  const who = input.pass.kind === 'iss' ? 'The station rises' : 'A dim Starlink crosses'
  const open = `${who} ${input.direction} at ${input.clock}.`
  const call = input.sky?.call
  const shared = call === 'go' ? "Clear skies, it's a go." : call === 'nogo' || call === 'maybe' ? input.sky?.label ?? '' : ''
  const glide = input.pass.kind === 'iss'
    ? 'It looks like a bright star that glides and does not blink.'
    : 'Starlink is a faint dot. The station is the bright one.'
  const kidExtra = call === 'nogo' || call === 'maybe' ? '' : glide
  return {
    kid: [open, kidExtra, shared].filter(Boolean).join(' '),
    adult: [open, input.pass.gradeReason, shared].filter(Boolean).join(' '),
  }
}
