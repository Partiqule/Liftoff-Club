import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import Script from 'next/script'
import { luckiest, nunito, titan } from './fonts'
import { PaperTone } from '@/components/paper-tone'
import { ClubAnalytics } from '@/components/analytics'
import { ClubProvider } from '@/components/club-provider'
import { AlertSheet } from '@/components/alert-sheet'
import { Header } from '@/components/header'
import { NativeBridge } from '@/components/native-bridge'
import { RememberSchedule } from '@/components/remember-schedule'
import { iosSchedule } from '@/lib/ios/schedule'
import { getLaunches } from '@/lib/launches'
import { briefsForShell, toBrief } from '@/lib/schedule'
import { siteUrl } from '@/lib/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'Liftoff Club', template: '%s · Liftoff Club' },
  description: 'Spot rockets and the space station with your kids.',
  applicationName: 'Liftoff Club',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Liftoff Club', statusBarStyle: 'black-translucent' },
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Liftoff Club',
    description: 'Spot rockets and the space station with your kids.',
    type: 'website',
    siteName: 'Liftoff Club',
    url: '/',
    images: [{ url: '/brand/share-saturn-v3.png', width: 1200, height: 630, alt: 'Liftoff Club' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Liftoff Club',
    description: 'Spot rockets and the space station with your kids.',
    images: ['/brand/share-saturn-v3.png'],
  },
}

export const viewport: Viewport = {
  themeColor: '#1f6f78',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
}

export const revalidate = 300

export default async function RootLayout({ children }: { children: ReactNode }) {
  const board = await getLaunches()
  const briefs = briefsForShell(board.launches).map(toBrief)
  const schedule = iosSchedule(board.launches, siteUrl())
  return (
    <html lang="en" className={`${luckiest.variable} ${titan.variable} ${nunito.variable}`} suppressHydrationWarning>
      <body>
        <div className="galaxy" aria-hidden="true">
          <div className="field-nebula" />
          <div className="field-stars field-stars-far" />
          <div className="field-stars field-stars-mid" />
          <div className="field-stars field-stars-near" />
        </div>
        <Script id="liftoff-voice" strategy="beforeInteractive">
          {`try{var s=JSON.parse(localStorage.getItem('liftoff-club-v1')||'{}');document.documentElement.dataset.voice=s.kidsMode===false?'adult':'kid';document.documentElement.dataset.night=s.nightRed===true?'red':'sky';}catch(e){document.documentElement.dataset.voice='kid';document.documentElement.dataset.night='sky';}`}
        </Script>
        <ClubProvider briefs={briefs}>
          <PaperTone />
          <NativeBridge />
          <RememberSchedule schedule={schedule} />
          <Header />
          {children}
          <AlertSheet />
          <ClubAnalytics />
        </ClubProvider>
      </body>
    </html>
  )
}
