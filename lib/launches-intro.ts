/** The line above the launch list. The count is the launches this page actually has. */
export function launchesIntro(count: number): string {
  const shown = Math.max(0, Math.floor(count))
  if (shown === 0) return 'Launches coming up.'
  if (shown === 1) return 'The next launch, soonest first.'
  return `The next ${shown} launches, soonest first.`
}
