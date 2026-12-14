export const ALERT_ASK_KEY = 'liftoff-club-alert-ask-v1'
export const ALERT_ASK_AGAIN_MS = 7 * 24 * 60 * 60 * 1000

export const ALERT_ASK_LINE = 'Want a heads up before liftoff?'
export const ALERT_ASK_BUTTON = 'Turn on alerts'
export const ALERT_HOME_LINE = 'Add Liftoff Club to your home screen to get alerts'
export const ALERT_HOME_STEPS = 'Tap Share, then Add to Home Screen.'
export const ALERT_HOME_BUTTON = 'Got it'
export const ALERT_LATER = 'Not now'
export const ALERTS_ON = 'Alerts are on'

export type AlertAsk = {
  dismissedAt: number | null
  repeats: number
}

export const EMPTY_ALERT_ASK: AlertAsk = { dismissedAt: null, repeats: 0 }

export function parseAlertAsk(raw: string | null): AlertAsk {
  if (!raw) return EMPTY_ALERT_ASK
  try {
    const parsed = JSON.parse(raw) as { dismissedAt?: unknown; repeats?: unknown }
    const dismissedAt = typeof parsed.dismissedAt === 'number' && Number.isFinite(parsed.dismissedAt) ? parsed.dismissedAt : null
    const repeats = typeof parsed.repeats === 'number' && parsed.repeats >= 1 ? 1 : 0
    return { dismissedAt, repeats }
  } catch {
    return EMPTY_ALERT_ASK
  }
}

export function shouldShowAlertSheet(input: { now: number; ask: AlertAsk; alertsOn: boolean; visited: boolean }): boolean {
  if (!input.visited || input.alertsOn) return false
  if (input.ask.repeats >= 1) return false
  if (input.ask.dismissedAt == null) return true
  return input.now - input.ask.dismissedAt >= ALERT_ASK_AGAIN_MS
}

/** First dismiss waits a week. The next dismiss is the last one. */
export function dismissAlertAsk(ask: AlertAsk, now: number): AlertAsk {
  if (ask.dismissedAt == null) return { dismissedAt: now, repeats: 0 }
  return { dismissedAt: now, repeats: 1 }
}
