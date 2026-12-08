'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { HomeGlobeFallback } from '@/components/home-globe-fallback'
import { useAfterLoad } from '@/components/use-after-load'
import type { HomeCard } from '@/lib/home-card'

const HomeGlobe = dynamic(() => import('@/components/home-globe').then((mod) => mod.HomeGlobe), {
  ssr: false,
  loading: () => <HomeGlobeFallback />,
})

/** The same orbit globe that used to sit on Home. Sky is where it lives now. */
export function OrbitNow({ launches }: { launches: HomeCard[] }) {
  const now = useOrbitNow()
  const globeReady = useAfterLoad()
  return globeReady ? <HomeGlobe launches={launches} now={now} /> : <HomeGlobeFallback />
}

function useOrbitNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}
