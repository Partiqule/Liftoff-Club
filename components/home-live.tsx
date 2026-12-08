'use client'

import { useEffect, useState } from 'react'
import { NextLaunchCard } from '@/components/next-launch'
import type { HomeCard } from '@/lib/home-card'
import { pickHomeLaunch } from '@/lib/schedule'

export function HomeLive({ launches }: { launches: HomeCard[] }) {
  const now = useHomeNow()
  const next = pickHomeLaunch(launches, now)
  return <NextLaunchCard launch={next} />
}

function useHomeNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}
