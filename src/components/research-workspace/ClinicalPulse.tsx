'use client'

import { useEffect, useMemo, useReducer, useState } from 'react'
import { PhaseDistributionChart } from './LazyPropertyCharts'
import { RESEARCH_AREAS } from '@/lib/research-areas'
import {
  filterIndexed,
  filtersToSearchParams,
  indexTrial,
  phaseDistribution,
  rapidUpdates,
  readPulseSnapshot,
  readSavedViews,
  trialDeltas,
  whitespacePhases,
  writePulseSnapshot,
  writeSavedView,
} from '@/lib/research-workspace/pulse'
import type { PulseFilters, SavedPulseView, TrialRecord } from '@/lib/research-workspace/types'
import MethodsPanel from './MethodsPanel'
import { useLoadOnHydrate } from '@/lib/use-hydrated'
import {
  PULSE_PAGE,
  canLoadMore,
  initialPulse,
  isLoadingPage,
  mergePage,
  pageError,
  pendingPulseQuery,
  pulseData,
  pulseReducer,
  type PulseData,
} from '@/lib/pulse-flow'
import { fetchTrialsPage } from '@/lib/pulse-client'

/** First-page results per query for this page load, so switching back is instant. */
const cache = new Map<string, PulseData>()

/** The registry query for a filter set; an empty box searches "peptide". */
const pulseQuery = (filters: PulseFilters) => filters.query.trim() || 'peptide'

export default function ClinicalPulse({
  filters,
  onChange,
}: {
  filters: PulseFilters
  onChange: (next: PulseFilters) => void
}) {
  const [draftQuery, setDraftQuery] = useState(filters.query)
  const [views, setViews] = useState<SavedPulseView[]>([])
  const [windowStart, setWindowStart] = useState(0)
  const [viewName, setViewName] = useState('')

  const query = pulseQuery(filters)
  const [pulse, dispatch] = useReducer(pulseReducer, query, (q) => initialPulse(q, cache.get(q) ?? null))

  useLoadOnHydrate(() => setViews(readSavedViews()))

  // Follow the parent's filters during render rather than in effects: a new
  // query re-seeds the box and the results; any filter change pages back to 1.
  const [seenQuery, setSeenQuery] = useState(filters.query)
  if (seenQuery !== filters.query) {
    setSeenQuery(filters.query)
    setDraftQuery(filters.query)
  }
  if (pulse.query !== query) dispatch({ type: 'query_changed', query, cached: cache.get(query) ?? null })
  const filterKey = [filters.phase, filters.status, filters.condition, filters.sponsor, filters.from, filters.to, filters.query].join('\u0000')
  const [seenFilterKey, setSeenFilterKey] = useState(filterKey)
  if (seenFilterKey !== filterKey) {
    setSeenFilterKey(filterKey)
    setWindowStart(0)
  }

  // First page for a query that isn't cached (debounced); falls back to the
  // last snapshot when the registry is unreachable.
  const pending = pendingPulseQuery(pulse)
  useEffect(() => {
    if (!pending) return
    const q = pending
    const ctrl = new AbortController()
    const timer = window.setTimeout(async () => {
      const page = await fetchTrialsPage(q, PULSE_PAGE, null, ctrl.signal)
      if (!page) return
      const prior = readPulseSnapshot(q)
      if (page.ok) {
        const stamp = new Date().toISOString()
        writePulseSnapshot({ savedAt: stamp, query: q, trials: page.trials })
        const data: PulseData = {
          trials: page.trials,
          total: page.totalCount ?? page.trials.length,
          nextToken: page.nextToken,
          asOf: stamp,
          staleNote: null,
          deltas: prior ? trialDeltas(prior.trials, page.trials) : [],
        }
        cache.set(q, { ...data, deltas: [] })
        dispatch({ type: 'loaded', query: q, data })
      } else if (prior) {
        dispatch({
          type: 'loaded',
          query: q,
          data: {
            trials: prior.trials,
            total: prior.trials.length,
            nextToken: null,
            asOf: prior.savedAt,
            staleNote: `Live registry unavailable. Showing the snapshot from ${prior.savedAt}.`,
            deltas: [],
          },
        })
      } else {
        dispatch({ type: 'failed', query: q, error: page.error })
      }
    }, 250)
    return () => {
      ctrl.abort()
      window.clearTimeout(timer)
    }
  }, [pending])

  const loaded = pulseData(pulse)
  const trials = useMemo(() => loaded?.trials ?? [], [loaded])
  const total = loaded?.total ?? 0
  const state = pulse.status
  const error = pulse.status === 'error' ? pulse.error : pageError(pulse)
  const loadingMore = isLoadingPage(pulse)
  const asOf = loaded?.asOf ?? null
  const staleNote = loaded?.staleNote ?? null
  const deltas = loaded?.deltas ?? []

  const indexed = useMemo(() => trials.map(indexTrial), [trials])
  const shown = useMemo(() => filterIndexed(indexed, filters), [indexed, filters])
  const phases = useMemo(() => phaseDistribution(shown), [shown])
  const gaps = useMemo(() => whitespacePhases(trials, shown), [trials, shown])
  const recent = useMemo(() => rapidUpdates(shown, new Date().toISOString().slice(0, 10)), [shown])
  const flow = useMemo(() => indicationFlow(shown), [shown])

  async function loadMore() {
    if (!loaded || !canLoadMore(pulse)) return
    const q = pulse.query
    dispatch({ type: 'page_started' })
    const page = await fetchTrialsPage(q, PULSE_PAGE, loaded.nextToken)
    if (!page) return
    if (!page.ok) {
      dispatch({ type: 'page_failed', query: q, error: page.error || 'Could not load the next page' })
      return
    }
    const merged = mergePage(loaded, page.trials, page.nextToken, page.totalCount)
    writePulseSnapshot({ savedAt: new Date().toISOString(), query: q, trials: merged.trials })
    cache.set(q, { ...merged, deltas: [] })
    dispatch({ type: 'page_loaded', query: q, incoming: page.trials, nextToken: page.nextToken, reportedTotal: page.totalCount })
  }

  const share = typeof window === 'undefined' ? '' : `${window.location.origin}/research-workspace?${filtersToSearchParams(filters, 'pulse')}`
  const moreAvailable = canLoadMore(pulse) || loadingMore

  return (
    <div className="space-y-6">
      <form
        className="grid gap-3 rounded-2xl border border-hairline bg-fill p-4 md:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault()
          onChange({ ...filters, query: draftQuery.trim() || 'peptide' })
        }}
      >
        <Field label="Registry query" id="pulse-q">
          <input id="pulse-q" value={draftQuery} onChange={(e) => setDraftQuery(e.target.value)} className={input} />
        </Field>
        <Field label="Phase" id="pulse-phase">
          <select id="pulse-phase" className={input} value={filters.phase} onChange={(e) => onChange({ ...filters, phase: e.target.value })}>
            <option value="">Any phase</option>
            <option value="early1">Early Phase 1</option>
            <option value="1">Phase 1</option>
            <option value="2">Phase 2</option>
            <option value="3">Phase 3</option>
            <option value="4">Phase 4</option>
            <option value="na">Not applicable</option>
          </select>
        </Field>
        <Field label="Status" id="pulse-status">
          <select id="pulse-status" className={input} value={filters.status} onChange={(e) => onChange({ ...filters, status: e.target.value })}>
            <option value="">Any status class</option>
            <option value="recruiting">Recruiting</option>
            <option value="active">Active, not recruiting</option>
            <option value="completed">Completed</option>
            <option value="stopped">Stopped</option>
            <option value="other">Other</option>
          </select>
        </Field>
        <Field label="Research area" id="pulse-cond">
          <select id="pulse-cond" className={input} value={filters.condition} onChange={(e) => onChange({ ...filters, condition: e.target.value })}>
            <option value="">Any mapped area</option>
            {RESEARCH_AREAS.map((area) => (
              <option key={area.slug} value={area.slug}>{area.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Sponsor" id="pulse-sponsor">
          <select id="pulse-sponsor" className={input} value={filters.sponsor} onChange={(e) => onChange({ ...filters, sponsor: e.target.value })}>
            <option value="">Any sponsor in this load</option>
            {[...new Set(trials.map((trial) => trial.sponsor).filter((name): name is string => Boolean(name)))].sort().map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Updated from" id="pulse-from">
            <input id="pulse-from" type="date" className={input} value={filters.from} onChange={(e) => onChange({ ...filters, from: e.target.value })} />
          </Field>
          <Field label="Updated to" id="pulse-to">
            <input id="pulse-to" type="date" className={input} value={filters.to} onChange={(e) => onChange({ ...filters, to: e.target.value })} />
          </Field>
        </div>
        <div className="md:col-span-3 flex flex-wrap items-center gap-2">
          <button type="submit" className="rounded-lg bg-[#7EE0B5] px-3 py-1.5 text-sm font-semibold text-[#0E1512]">
            Search registry
          </button>
          <button
            type="button"
            className="rounded-lg border border-hairline px-3 py-1.5 text-sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(share)
              } catch {
                /* ignore */
              }
            }}
          >
            Copy filter URL
          </button>
          <input
            aria-label="Saved view name"
            value={viewName}
            onChange={(e) => setViewName(e.target.value)}
            placeholder="Name this view"
            className={`${input} max-w-[180px]`}
          />
          <button
            type="button"
            className="rounded-lg border border-hairline px-3 py-1.5 text-sm"
            onClick={() => {
              if (!viewName.trim()) return
              writeSavedView(viewName.trim(), filters)
              setViews(readSavedViews())
              setViewName('')
            }}
          >
            Save on this browser
          </button>
        </div>
        {views.length > 0 && (
          <div className="md:col-span-3 flex flex-wrap gap-2" aria-label="Saved views">
            {views.map((v) => (
              <button key={v.name} type="button" className="rounded-full border border-hairline px-3 py-1 text-xs" onClick={() => onChange(v.filters)}>
                {v.name}
              </button>
            ))}
          </div>
        )}
      </form>

      {asOf && <p className="text-xs text-ink-subtle">Data as of {asOf}. Counts below are derived from the loaded studies, not a ranking.</p>}
      {staleNote && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm" role="status">{staleNote}</p>}
      {deltas.length > 0 && (
        <section className="rounded-2xl border border-hairline p-4" aria-label="Changes since the last snapshot">
          <h2 className="text-sm font-medium">Changes since the previous snapshot</h2>
          <ul className="mt-2 space-y-1 text-sm text-ink/75">
            {deltas.slice(0, 12).map((delta) => (
              <li key={`${delta.nctId}-${delta.field}`}>
                <a className="text-accent hover:underline" href={`https://clinicaltrials.gov/study/${delta.nctId}`}>{delta.nctId}</a>
                {' '}{delta.field}: {delta.before} → {delta.after}
              </li>
            ))}
          </ul>
        </section>
      )}
      {state === 'loading' && <p className="text-sm text-ink-subtle" role="status">Loading ClinicalTrials.gov…</p>}
      {state === 'error' && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-400/10 p-4 text-sm" role="alert">
          <p>{error}</p>
          <p className="mt-2">
            Open the same query on{' '}
            <a className="text-accent underline" href={`https://clinicaltrials.gov/search?term=${encodeURIComponent(filters.query)}`}>
              ClinicalTrials.gov
            </a>
            .
          </p>
        </div>
      )}
      {state === 'ready' && shown.length === 0 && (
        <div className="rounded-xl border border-dashed border-hairline p-8 text-center text-sm text-ink-subtle">
          <p>
            None of the {trials.length} loaded studies match these filters. The registry reports about {total} hits for the query.
          </p>
          {moreAvailable && (
            <button type="button" className="mt-3 rounded-lg border border-hairline px-3 py-1.5 text-sm text-ink" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Loading…' : 'Load the next page'}
            </button>
          )}
        </div>
      )}

      {state === 'ready' && shown.length > 0 && (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            <Signal title="Loaded" body={`${shown.length} match of ${trials.length} loaded. Registry total about ${total}. Filters apply to loaded studies.`} />
            <Signal
              title="Whitespace"
              body={gaps.length ? `Filters removed every study in: ${gaps.join(', ')}.` : 'Every phase in the loaded set still has at least one study.'}
            />
            <Signal
              title="Rapid change"
              body={recent.length ? `${recent.length} loaded studies updated in the last 90 days.` : 'No loaded study lists an update in the last 90 days.'}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <figure className="rounded-2xl border border-hairline bg-fill p-4">
              <figcaption className="mb-2 text-sm font-medium">Phase distribution</figcaption>
              <PhaseDistributionChart phases={phases} />
            </figure>
            <figure className="rounded-2xl border border-hairline bg-fill p-4">
              <figcaption className="mb-2 text-sm font-medium">Indication → phase</figcaption>
              <p className="mb-3 text-xs text-ink-subtle">Top conditions in this page, split by the study’s first listed phase.</p>
              <ul className="space-y-2">
                {flow.map((row) => (
                  <li key={row.condition}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span>{row.condition}</span>
                      <span className="text-ink-subtle">{row.total}</span>
                    </div>
                    <div className="flex h-2 overflow-hidden rounded-full bg-surface">
                      {row.parts.map((part) => (
                        <div key={part.phase} style={{ width: `${(part.count / row.total) * 100}%`, background: part.color }} title={`${part.phase}: ${part.count}`} />
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </figure>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-hairline">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-fill text-xs uppercase tracking-wide text-ink-subtle">
                <tr>
                  <th className="px-3 py-2">Study</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Phase</th>
                  <th className="px-3 py-2">Updated</th>
                </tr>
              </thead>
              <tbody>
                {shown.slice(windowStart, windowStart + 25).map((t) => (
                  <tr key={t.nctId} className="border-t border-hairline">
                    <td className="px-3 py-2">
                      <a className="font-medium text-accent hover:underline" href={`https://clinicaltrials.gov/study/${t.nctId}`}>
                        {t.title}
                      </a>
                      <p className="text-xs text-ink-subtle">{t.nctId} · {t.sponsor ?? 'Sponsor not listed'} · {t.conditions.slice(0, 2).join(', ') || 'Condition not listed'}</p>
                    </td>
                    <td className="px-3 py-2">{t.status.replaceAll('_', ' ')}</td>
                    <td className="px-3 py-2">{t.phases.join(', ') || '—'}</td>
                    <td className="px-3 py-2">{t.lastUpdate ?? 'Status date not in this registry record'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2 text-sm">
            <button type="button" className="rounded-lg border border-hairline px-3 py-1.5" disabled={windowStart === 0} onClick={() => setWindowStart((n) => Math.max(0, n - 25))}>
              Previous rows
            </button>
            <button type="button" className="rounded-lg border border-hairline px-3 py-1.5" disabled={windowStart + 25 >= shown.length} onClick={() => setWindowStart((n) => n + 25)}>
              Next rows
            </button>
            <span className="self-center text-xs text-ink-subtle">Rows {shown.length === 0 ? 0 : windowStart + 1}–{Math.min(windowStart + 25, shown.length)} of {shown.length}</span>
          </div>
          {moreAvailable && (
            <button type="button" className="rounded-lg border border-hairline px-3 py-1.5 text-sm" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Loading…' : `Load ${PULSE_PAGE} more`}
            </button>
          )}
          {error && state === 'ready' && <p className="text-sm text-rose-300" role="alert">{error}</p>}
          <MethodsPanel items={PULSE_METHODS} />
        </>
      )}
    </div>
  )
}

const PULSE_METHODS = [
  { term: 'Source', text: 'ClinicalTrials.gov v2 studies API, through /api/trials. Each row links to the official study page. The status date is the registry last-update date when the record includes one.' },
  { term: 'Filters', text: 'Phase and status are normalized classes. Indication is a research-area slug assigned when a listed condition matches that area’s matchers. Sponsor is an exact name from the loaded set.' },
  { term: 'Deltas', text: 'Compared with the previous snapshot for the same query stored in this browser. Only status, enrollment, and last-update changes on a study that was already loaded are listed.' },
  { term: 'Derived counts', text: 'Phase bars and the indication flow describe the loaded studies after filters. They are not a ranking and they are not a recommendation.' },
]

function indicationFlow(trials: TrialRecord[]): { condition: string; total: number; parts: { phase: string; count: number; color: string }[] }[] {
  const colors = ['#7EE0B5', '#7DD3FC', '#C4B5FD', '#F9A8D4', '#FDE68A']
  const map = new Map<string, Map<string, number>>()
  for (const t of trials) {
    const condition = t.conditions[0] ?? 'Unspecified'
    const phase = t.phases[0] ?? 'N/A'
    const inner = map.get(condition) ?? new Map()
    inner.set(phase, (inner.get(phase) ?? 0) + 1)
    map.set(condition, inner)
  }
  return [...map.entries()]
    .map(([condition, phases]) => {
      const parts = [...phases.entries()].map(([phase, count], i) => ({ phase, count, color: colors[i % colors.length] }))
      const total = parts.reduce((n, p) => n + p.count, 0)
      return { condition, total, parts }
    })
    .sort((a, b) => b.total - a.total)
    .slice(0, 6)
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <label htmlFor={id} className="block text-xs text-ink-subtle">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  )
}

function Signal({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-hairline bg-fill p-4">
      <p className="text-xs uppercase tracking-wide text-ink-subtle">{title}</p>
      <p className="mt-1 text-sm text-ink/80">{body}</p>
    </div>
  )
}

const input = 'w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent'
