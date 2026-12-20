'use client'

import { discoveryEvent } from '@/lib/discovery-events'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { track } from '@vercel/analytics'
import { Info, X } from 'lucide-react'
import { isLegacyArrival, LEGACY_ARRIVAL_PARAM } from '@/lib/legacy-arrival'

// Shown once to a visitor redirected from an old /commerce/*.jsp store URL
// (src/app/commerce/[...path]/route.ts adds ?from=legacy). Those visitors came
// for a product page that no longer exists; without a word of explanation most
// of them left. The marker is read after hydration (the page stays static) and
// then removed from the address bar, so a copied or bookmarked link is clean.

function focusCatalogSearch() {
  discoveryEvent('legacy_search_started')
  const input = document.querySelector<HTMLInputElement>('input[type="search"]')
  input?.focus()
  input?.scrollIntoView({ block: 'center' })
}

export default function LegacyArrivalNotice() {
  const [arrival, setArrival] = useState<'catalog' | 'compound' | null>(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    if (!isLegacyArrival(url.search)) return
    url.searchParams.delete(LEGACY_ARRIVAL_PARAM)
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    const kind = url.pathname === '/catalog' ? 'catalog' : 'compound'
    if (kind === 'compound') discoveryEvent('legacy_match_found')
    track('legacy_arrival', { landing: kind })
    // Reading the URL is only possible after hydration, so this one-off state
    // update is the point of the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setArrival(kind)
  }, [])

  if (!arrival) return null

  return (
    <aside
      aria-label="About the link you followed"
      className="mx-auto mt-4 flex max-w-6xl items-start gap-3 rounded-xl border border-hairline-strong bg-fill px-4 py-3 text-sm text-ink md:mx-10 xl:mx-auto"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
      <div className="flex-1 leading-relaxed">
        <p>
          The product page you followed belonged to an online store that used to be at
          this address and no longer exists. AmericanPeptide.com is now an open peptide
          research reference.
        </p>
        <p className="mt-1 text-ink-muted">
          {arrival === 'catalog' ? (
            <>
              Search the catalog for the compound you were looking for.{' '}
              <button type="button" onClick={focusCatalogSearch} className="font-semibold text-accent underline underline-offset-2">
                Search the catalog
              </button>
            </>
          ) : (
            <>
              This is the closest matching compound reference.{' '}
              <Link href="/catalog" className="font-semibold text-accent underline underline-offset-2">
                Browse the full catalog
              </Link>
            </>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setArrival(null)}
        aria-label="Dismiss notice"
        className="rounded-md p-1 text-ink-muted hover:bg-fill-strong hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </aside>
  )
}
