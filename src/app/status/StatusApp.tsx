'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, Shield } from 'lucide-react'
import LookupView from './LookupView'
import StateMapView from './StateMapView'
import DirectoryView from './DirectoryView'
import ChangelogView from './ChangelogView'
import { STATUS_VERIFIED_LABEL, searchCatalog } from '@/lib/peptide-status'
import './status.css'

const TABS = [
  { id: 'lookup', label: 'Lookup Matrix' },
  { id: 'map', label: 'State Map' },
  { id: 'directory', label: 'Peptide Directory' },
  { id: 'changelog', label: 'Policy Changelog' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function StatusApp() {
  const [tab, setTab] = useState<TabId>('lookup')
  const [query, setQuery] = useState('')
  const [peptideId, setPeptideId] = useState('')
  const [stateCode, setStateCode] = useState('')
  const hits = useMemo(() => searchCatalog(query), [query])
  const showHits = query.trim().length > 0

  function goLookup(nextPeptide?: string, nextState?: string) {
    if (nextPeptide) setPeptideId(nextPeptide)
    if (nextState) setStateCode(nextState)
    setTab('lookup')
    setQuery('')
  }

  return (
    <div className="peptide-status">
      <header className="sticky top-0 z-40 border-b border-slate-300 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-3">
            <Link href="/status" className="inline-flex items-center gap-2 text-slate-900 no-underline">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
                <Shield className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-semibold tracking-tight">PeptideStatus</span>
                <span className="block text-[11px] text-slate-600">U.S. rules & pharmacy shipping</span>
              </span>
            </Link>
            <span className="whitespace-nowrap rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-700 md:hidden">
              Last Verified: {STATUS_VERIFIED_LABEL}
            </span>
          </div>

          <div className="relative min-w-0 flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <label htmlFor="status-global-search" className="sr-only">
              Search peptides, states, and policy events
            </label>
            <input
              id="status-global-search"
              role="combobox"
              aria-expanded={showHits}
              aria-controls="status-global-search-results"
              aria-autocomplete="list"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search peptides, states, or policy events"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500"
            />
            {showHits && (
              <div
                id="status-global-search-results"
                role="listbox"
                className="absolute z-40 mt-1 max-h-80 w-full overflow-auto rounded-lg border border-slate-300 bg-white p-2 shadow-lg"
              >
                {hits.peptides.length + hits.states.length + hits.events.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-slate-700">No matches for “{query.trim()}”.</p>
                ) : (
                  <div className="space-y-2">
                    {hits.peptides.slice(0, 5).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="option"
                        aria-selected={peptideId === p.id}
                        onClick={() => goLookup(p.id)}
                        className="block min-h-11 w-full rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        <span className="font-medium text-slate-900">{p.displayLabel}</span>
                        <span className="block text-xs text-slate-600">Peptide · {p.federalLabel}</span>
                      </button>
                    ))}
                    {hits.states.slice(0, 5).map((s) => (
                      <button
                        key={s.code}
                        type="button"
                        role="option"
                        aria-selected={stateCode === s.code}
                        onClick={() => {
                          setStateCode(s.code)
                          setTab('map')
                          setQuery('')
                        }}
                        className="block min-h-11 w-full rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        <span className="font-medium text-slate-900">{s.name}</span>
                        <span className="block text-xs text-slate-600">State · {s.code}</span>
                      </button>
                    ))}
                    {hits.events.slice(0, 4).map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => {
                          setTab('changelog')
                          setQuery(event.title)
                        }}
                        className="block min-h-11 w-full rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        <span className="font-medium text-slate-900">{event.title}</span>
                        <span className="block text-xs text-slate-600">Changelog · {event.date}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <span className="hidden rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-700 md:inline-flex">
            Last Verified: {STATUS_VERIFIED_LABEL}
          </span>
        </div>

        <nav aria-label="PeptideStatus views" className="mx-auto flex max-w-6xl flex-wrap gap-1 px-4 pb-3">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
              className={`min-h-11 rounded-lg px-3 text-sm font-medium ${
                tab === item.id ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="border-b border-slate-300 bg-slate-100">
        <p className="mx-auto max-w-6xl px-4 py-2 text-xs leading-relaxed text-slate-700">
          Regulatory tracking for informational purposes only — not legal or medical advice. Research
          Use Only (RUO) peptides labeled for human use are unapproved drugs under federal law.
          Confirm every pathway against the cited agency or board source before acting.
        </p>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6">
        {tab === 'lookup' && (
          <LookupView peptideId={peptideId} stateCode={stateCode} onPeptide={setPeptideId} onState={setStateCode} />
        )}
        {tab === 'map' && <StateMapView selectedCode={stateCode} onSelect={setStateCode} />}
        {tab === 'directory' && <DirectoryView query={query} />}
        {tab === 'changelog' && <ChangelogView query={query} />}
      </div>

      <footer className="border-t border-slate-300 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-600 md:flex-row md:items-center md:justify-between">
          <p>PeptideStatus is an AmericanPeptide informational dashboard. Snapshot date {STATUS_VERIFIED_LABEL}.</p>
          <Link href="/" className="font-medium underline underline-offset-2">
            Back to AmericanPeptide.com
          </Link>
        </div>
      </footer>
    </div>
  )
}
