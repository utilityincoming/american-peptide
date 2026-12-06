'use client'

import { useEffect, useMemo, useReducer, useState } from 'react'
import { Search, ExternalLink, Users } from 'lucide-react'
import { ClinicalPulseIcon } from '@/components/ResearchToolIcons'
import { Skeleton } from '@/components/Skeleton'
import { lastData, pendingQuery, searchReducer, type SearchState } from '@/lib/search-flow'
import { searchTrials, type Trial, type TrialResults } from '@/lib/search-client'

type Filter = 'all' | 'recruiting' | 'completed' | 'phase1' | 'phase2' | 'phase3'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'recruiting', label: 'Recruiting' },
  { id: 'completed', label: 'Completed' },
  { id: 'phase1', label: 'Phase 1' },
  { id: 'phase2', label: 'Phase 2' },
  { id: 'phase3', label: 'Phase 3' },
]

const INITIAL_QUERY = 'peptide therapeutics'

export default function TrialsPage() {
  const [query, setQuery] = useState(INITIAL_QUERY)
  const [search, dispatch] = useReducer(
    searchReducer<TrialResults>,
    INITIAL_QUERY,
    (query): SearchState<TrialResults> => ({ status: 'loading', query, previous: null }),
  )
  const status = search.status
  const results = lastData(search)
  const trials = useMemo(() => results?.trials ?? [], [results])
  const totalCount = results?.totalCount ?? 0
  const errorMsg = search.status === 'error' ? search.error : ''
  const [filter, setFilter] = useState<Filter>('all')

  // Fetch whenever a query is loading; dispatch only from the async result.
  const pending = pendingQuery(search)
  useEffect(() => {
    if (!pending) return
    const controller = new AbortController()
    ;(async () => {
      const event = await searchTrials(pending, controller.signal)
      if (event) dispatch(event)
    })()
    return () => controller.abort()
  }, [pending])

  const filtered = useMemo(() => {
    if (filter === 'all') return trials
    if (filter === 'recruiting') return trials.filter((t) => t.status === 'RECRUITING')
    if (filter === 'completed') return trials.filter((t) => t.status === 'COMPLETED')
    if (filter === 'phase1') return trials.filter((t) => t.phases.includes('Phase 1'))
    if (filter === 'phase2') return trials.filter((t) => t.phases.includes('Phase 2'))
    if (filter === 'phase3') return trials.filter((t) => t.phases.includes('Phase 3'))
    return trials
  }, [trials, filter])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (trimmed) dispatch({ type: 'started', query: trimmed })
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* ── Page identity ── */}
      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-accent/15">
          <ClinicalPulseIcon className="h-4 w-4 text-accent" />
        </div>
        <div>
          <h1 className="inline text-sm font-medium">Clinical Trials</h1>
          <span className="ml-2 hidden text-xs text-ink-subtle sm:inline">
            ClinicalTrials.gov
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
        {/* ── Search bar ── */}
        <form onSubmit={handleSubmit} className="mb-5">
          <div className="flex items-center gap-3 rounded-2xl border border-hairline bg-fill px-4 py-3 transition-colors focus-within:border-accent/25">
            <Search className="h-4 w-4 flex-shrink-0 text-ink-subtle" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clinical trials…"
              className="flex-1 bg-transparent text-sm text-ink placeholder-ink/20 outline-none"
            />
            {status === 'loading' && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-accent/30 border-t-[#7EE0B5]" />
            )}
            <button
              type="submit"
              className="rounded-lg bg-[#7EE0B5] px-3 py-1 text-xs font-medium text-[#0E1512] transition-colors hover:bg-[#A6F0CC]"
            >
              Search
            </button>
          </div>
        </form>

        {/* ── Filters ── */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                filter === f.id
                  ? 'border-accent/30 bg-accent/[0.08] text-accent'
                  : 'border-hairline bg-fill text-ink/50 hover:border-hairline-strong hover:text-ink/80'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* ── Counts ── */}
        {status === 'success' && (
          <p className="mb-5 text-xs text-ink-subtle">
            Showing {filtered.length} of {trials.length} loaded
            {totalCount > trials.length && ` · ${totalCount.toLocaleString()} total matches on ClinicalTrials.gov`}
          </p>
        )}

        {/* ── States ── */}
        {status === 'loading' && trials.length === 0 && (
          <div role="status" aria-label="Loading trials…" className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-hairline bg-fill p-5"
              >
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-24" />
                </div>
                <Skeleton className="mt-3 h-4 w-3/4" />
                <Skeleton className="mt-2 h-3 w-1/2" />
              </div>
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/[0.04] px-5 py-4">
            <p className="text-sm text-red-300/90">Search error</p>
            <p className="mt-1 text-xs text-red-300/60">{errorMsg}</p>
          </div>
        )}

        {status === 'success' && filtered.length === 0 && (
          <div className="rounded-2xl border border-hairline bg-fill py-16 text-center">
            <p className="text-sm text-ink-subtle">No trials match this filter</p>
            <p className="mt-1 text-xs text-ink-subtle">
              Try a different filter or search term.
            </p>
          </div>
        )}

        {status === 'success' && filtered.length > 0 && (
          <div className="space-y-3">
            {filtered.map((t) => (
              <TrialCard key={t.nctId} trial={t} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function PhaseBadge({ phase }: { phase: string }) {
  const styles: Record<string, string> = {
    'Phase 1': 'border-blue-400/25 bg-blue-400/[0.08] text-blue-300',
    'Phase 2': 'border-amber-400/25 bg-amber-400/[0.08] text-amber-300',
    'Phase 3': 'border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300',
  }
  const cls =
    styles[phase] ?? 'border-hairline bg-fill-strong text-ink-subtle'
  return (
    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${cls}`}>
      {phase}
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    RECRUITING: 'border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300',
    COMPLETED: 'border-hairline-strong bg-fill-strong text-ink-subtle',
    ACTIVE_NOT_RECRUITING: 'border-amber-400/25 bg-amber-400/[0.08] text-amber-300',
  }
  const cls = styles[status] ?? 'border-hairline bg-fill text-ink-subtle'
  const label = status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
  return (
    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${cls}`}>
      {label}
    </span>
  )
}

function TrialCard({ trial }: { trial: Trial }) {
  return (
    <div className="bench-panel p-5 transition-colors hover:border-accent/20">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <a
          href={`https://clinicaltrials.gov/study/${trial.nctId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="scientific-badge text-accent hover:underline"
        >
          {trial.nctId}
          <ExternalLink className="h-3 w-3" />
        </a>
        <StatusBadge status={trial.status} />
        {trial.phases.map((p) => (
          <PhaseBadge key={p} phase={p} />
        ))}
      </div>

      <h3 className="mb-3 text-sm leading-snug text-ink/85">{trial.title}</h3>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-subtle">
        {trial.sponsor && (
          <span>
            <span className="text-ink-subtle">Sponsor:</span>{' '}
            <span className="text-ink/65">{trial.sponsor}</span>
          </span>
        )}
        {trial.enrollment !== null && (
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3 text-ink-subtle" />
            <span className="text-ink/65">{trial.enrollment.toLocaleString()}</span>
            <span className="text-ink-subtle">enrolled</span>
          </span>
        )}
      </div>
    </div>
  )
}
