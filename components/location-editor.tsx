'use client'

import { useRef, useState, type FormEvent } from 'react'
import { placeFromBrowser, useClub } from '@/components/club-provider'
import { ZonePicker } from '@/components/zone-picker'
import type { Place } from '@/lib/types'

export function LocationEditor({ heading = true, mode = 'full' }: { heading?: boolean; mode?: 'home' | 'full' }) {
  const { settings, setLocation } = useClub()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'search' | 'device' | null>(null)
  const [latText, setLatText] = useState('')
  const [lonText, setLonText] = useState('')
  const timer = useRef<number | null>(null)

  async function search(text: string) {
    setBusy('search')
    setError(null)
    try {
      const response = await fetch(`/api/places?q=${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(12_000) })
      if (!response.ok) throw new Error('places')
      const body = (await response.json()) as { places?: Place[] }
      const found = Array.isArray(body.places) ? body.places : []
      setResults(found)
      if (found.length === 0) setError('No town matched. Try a city name.')
    } catch {
      setError('The place search did not answer. Try again in a moment.')
    } finally {
      setBusy(null)
    }
  }

  function onQuery(value: string) {
    setQuery(value)
    if (timer.current) window.clearTimeout(timer.current)
    const text = value.trim()
    if (text.length < 2) {
      setResults([])
      setError(null)
      return
    }
    timer.current = window.setTimeout(() => {
      void search(text)
    }, 280)
  }

  function onSearch(event: FormEvent) {
    event.preventDefault()
    const text = query.trim()
    if (text.length < 2) return
    void search(text)
  }

  async function onDevice() {
    setBusy('device')
    setError(null)
    try {
      const place = await placeFromBrowser()
      setLocation(place)
      setResults([])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Location was not available.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div id="place">
      {heading ? <h2>Where you watch from</h2> : null}
      {mode === 'home' ? null : settings.location ? (
        <p className="lede">
          Watching from <strong>{settings.location.label}</strong>.
        </p>
      ) : (
        <p className="lede">A city or ZIP is enough. It stays on this device.</p>
      )}
      <form onSubmit={onSearch}>
        <label className="sr-only" htmlFor="place-query">
          City or ZIP
        </label>
        <input
          id="place-query"
          className="field"
          value={query}
          placeholder="City or ZIP"
          autoComplete="off"
          onChange={(event) => onQuery(event.target.value)}
        />
        {results.length > 0 ? (
          <ul className="results">
            {results.map((place) => (
              <li key={`${place.label}-${place.lat}`}>
                <button
                  type="button"
                  onClick={() => {
                    setLocation(place)
                    setResults([])
                    setQuery('')
                  }}
                >
                  {place.label}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="form-row">
          <button className="btn btn-fill" type="button" onClick={() => void onDevice()} disabled={busy !== null}>
            {busy === 'device' ? 'Finding you…' : 'Use my location'}
          </button>
        </div>
      </form>
      {error ? <p className="error">{error}</p> : null}
      {mode === 'home' ? null : (
      <details className="quiet-more">
        <summary>Change time zone</summary>
        <ZonePicker />
      </details>
      )}
      {mode === 'home' ? null : (
      <details className="quiet-more">
        <summary>Or enter coordinates</summary>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const lat = Number(latText)
            const lon = Number(lonText)
            if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
              setError('Latitude must be between -90 and 90, and longitude between -180 and 180.')
              return
            }
            setLocation({
              label: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
              lat,
              lon,
              timezone: settings.location?.timezone || 'UTC',
              source: 'search',
            })
            setError(null)
          }}
        >
        <div className="form-row">
          <label>
            Latitude
            <input className="field" inputMode="decimal" value={latText} onChange={(event) => setLatText(event.target.value)} />
          </label>
          <label>
            Longitude
            <input className="field" inputMode="decimal" value={lonText} onChange={(event) => setLonText(event.target.value)} />
          </label>
          <button className="btn btn-quiet" type="submit">
            Use these coordinates
          </button>
        </div>
        </form>
      </details>
      )}
    </div>
  )
}
