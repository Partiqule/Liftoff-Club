'use client'

import { FREE_LINE } from '@/lib/pro/access-gate'

export function PreviewBanner({ email }: { email: string | null }) {
  if (!email) return null
  return (
    <p className="wrap meta">
      Signed in as {email}. {FREE_LINE}
    </p>
  )
}
