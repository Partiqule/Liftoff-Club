import type { Metadata } from 'next'
import { Footer } from '@/components/footer'
import { SettingsPanel } from '@/components/settings-panel'

export const metadata: Metadata = {
  title: 'For parents',
  description: 'Kids mode, night red, a saved town, and bedtime for alerts. No accounts.',
}

export default function SettingsPage() {
  return (
    <>
      <main id="content" className="wrap page">
        <h1>For parents</h1>
        <p className="lede">Set up your town and bedtime. No accounts.</p>
        <SettingsPanel />
      </main>
      <Footer />
    </>
  )
}
