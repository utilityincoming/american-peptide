'use client'

import StructureCard from '@/components/StructureCard'

import { useEffect, useReducer, useState } from 'react'
import { Search } from 'lucide-react'
import { Skeleton, SkeletonMolecule } from '@/components/Skeleton'
import { idleSearch, pendingQuery, searchReducer, type SearchState } from '@/lib/search-flow'
import { searchCompounds, type Compound } from '@/lib/search-client'

export default function CompoundSearch() {
  const [query, setQuery] = useState('')
  const [search, dispatch] = useReducer(searchReducer<Compound[]>, idleSearch as SearchState<Compound[]>)
  const status = search.status
  const results = search.status === 'success' ? search.data : []
  const errorMsg = search.status === 'error' ? search.error : ''

  // Debounce typing into search events (dispatched from the timer, not the
  // effect body). An empty box clears the results.
  useEffect(() => {
    const trimmed = query.trim()
    const t = setTimeout(
      () => dispatch(trimmed ? { type: 'started', query: trimmed } : { type: 'cleared' }),
      300,
    )
    return () => clearTimeout(t)
  }, [query])

  // Fetch whenever a query is loading; dispatch only from the async result.
  const pending = pendingQuery(search)
  useEffect(() => {
    if (!pending) return
    const controller = new AbortController()
    ;(async () => {
      const event = await searchCompounds(pending, controller.signal)
      if (event) dispatch(event)
    })()
    return () => controller.abort()
  }, [pending])

  return (
    <div>
      {/* ── Search bar ── */}
      <div className="mb-8">
        <div className="flex items-center gap-3 rounded-2xl border border-hairline bg-fill px-4 py-3 transition-colors focus-within:border-accent/25">
          <Search className="h-4 w-4 flex-shrink-0 text-ink-subtle" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any compound in PubChem (e.g. semaglutide, oxytocin, melittin)…"
            className="flex-1 bg-transparent text-sm text-ink placeholder-ink/20 outline-none"
          />
          {status === 'loading' && (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-accent/30 border-t-[#7EE0B5]" />
          )}
        </div>
        <p className="mt-2 ml-1 text-[10px] text-ink/20">
          Data source: PubChem (NIH National Library of Medicine)
        </p>
      </div>

      {/* ── States ── */}
      {status === 'loading' && (
        <div
          role="status"
          aria-label="Searching PubChem…"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <CompoundCardSkeleton key={i} />
          ))}
        </div>
      )}

      {status === 'idle' && (
        <div className="py-16 text-center text-sm text-ink-subtle">
          Type a compound name to search PubChem&apos;s 100M+ chemical records.
        </div>
      )}

      {status === 'empty' && (
        <div className="rounded-2xl border border-hairline bg-fill py-16 text-center">
          <p className="text-sm text-ink-subtle">No compound found</p>
          <p className="mt-1 text-xs text-ink-subtle">
            Try a different name, IUPAC identifier, or common synonym.
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="rounded-2xl border border-red-400/20 bg-red-400/[0.04] px-5 py-4">
          <p className="text-sm text-red-300/90">Search error</p>
          <p className="mt-1 text-xs text-red-300/60">{errorMsg}</p>
        </div>
      )}

      {status === 'success' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((c) => (
            <CompoundCard key={c.cid} compound={c} />
          ))}
        </div>
      )}
    </div>
  )
}

// Mirrors CompoundCard's shape so results swap in without layout shift.
function CompoundCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-hairline bg-fill">
      <div className="flex h-48 items-center justify-center border-b border-hairline bg-fill p-4">
        <SkeletonMolecule className="h-12 w-12" />
      </div>
      <div className="flex flex-col gap-2.5 p-4">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-2/5" />
        <Skeleton className="mt-1 h-3 w-5/6" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  )
}

function CompoundCard({ compound }: { compound: Compound }) {
  return (
    <article className="bench-panel flex flex-col gap-3 p-3">
      <h3 className="text-sm font-semibold leading-snug">{compound.name}</h3>
      <StructureCard cid={compound.cid} formula={compound.molecularFormula}
        molecularWeight={compound.molecularWeight} name={compound.name} />
    </article>
  )
}
