/**
 * One club mark. A round stitched badge drawn for Liftoff Club.
 * It is an original circle, not a copy of a real mission patch.
 */
export function Patch({ provider, rocket }: { provider: string; rocket: string }) {
  return (
    <svg className="patch" viewBox="0 0 72 72" role="img" aria-label={`Liftoff Club mark for ${provider} ${rocket}`}>
      <circle cx="36" cy="36" r="34" fill="#1B2A4A" />
      <circle cx="36" cy="36" r="30" fill="none" stroke="#E2B340" strokeWidth="2" strokeDasharray="3 2" />
      <circle cx="36" cy="36" r="24" fill="none" stroke="#F3EBDD" strokeWidth="1.4" strokeDasharray="2 2.4" />
      <circle cx="36" cy="36" r="4" fill="#E25A2A" />
    </svg>
  )
}
