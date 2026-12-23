'use client'

import { discoveryEvent } from '@/lib/discovery-events'
import StructureCard from '@/components/StructureCard'

import { useEffect, useReducer } from 'react'
import { Skeleton, SkeletonMolecule } from '@/components/Skeleton'
import { pendingQuery, searchReducer } from '@/lib/search-flow'
import { searchCompounds, type Compound } from '@/lib/search-client'

// Only mounted after an explicit request. Remount on another submission.
export default function CompoundResults({ name, recovery = false }: { name: string; recovery?: boolean }) {
  const [search, dispatch] = useReducer(searchReducer<Compound[]>, { status: 'loading', query: name, previous: null })
  const status = search.status
  const results = search.status === 'success' ? search.data : []

  // Fetch whenever a query is loading; dispatch only from the async result.
  const pending = pendingQuery(search)
  useEffect(() => {
    if (!pending) return
    const controller = new AbortController()
    ;(async () => {
      const event = await searchCompounds(pending, controller.signal)
      if (controller.signal.aborted || !event) return
      if (recovery && event.type === 'succeeded') discoveryEvent('search_recovered')
      dispatch(event)
    })()
    return () => controller.abort()
  }, [pending, recovery])

  return (
    <div className="mt-5 text-left text-ink wrap-anywhere">
      <p className="mb-3 text-sm text-ink-muted" role="status">
        PubChem · {status === 'loading' ? 'Searching' : 'Results for'} “{name}”
        {status === 'success' && ` · ${results.length} found`}
      </p>
      {status === 'loading' && (
        <div
          role="status"
          aria-label="Searching PubChem…"
          className="grid grid-cols-1 gap-4 lg:grid-cols-2"
        >
          {Array.from({ length: 2 }).map((_, i) => (
            <CompoundCardSkeleton key={i} />
          ))}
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
        <div role="alert" className="rounded-xl border border-hairline bg-panel px-5 py-4">
          <p className="text-sm text-ink">Search error</p>
          <p className="mt-1 text-xs text-ink">{search.status === 'error' && search.error}</p>
        </div>
      )}

      {status === 'success' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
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
