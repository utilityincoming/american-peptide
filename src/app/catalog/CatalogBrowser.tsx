'use client'

import Image from 'next/image'
import { atlasPath, hasAtlasFigures } from '@/lib/atlas-figures'
import { vialColor } from '@/lib/vial-color'
import { createSequenceIndex, matchesFacets, searchSequences, type MotifHit } from '@/lib/catalog-search'
import MotifSnippet from '@/components/MotifSnippet'
import { comparisonHref, MAX_COMPARE } from '@/lib/comparison-ids'
import ComparisonProfiles from '@/components/ComparisonProfiles'
import { catalogStructure } from '@/lib/peptide-visuals'
import Link from '@/components/HoverPrefetchLink'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLoadOnHydrate } from '@/lib/use-hydrated'
import {
  ArrowRight,
  Check,
  GitCompareArrows,
  LayoutGrid,
  Plus,
  Search,
  SlidersHorizontal,
  Table2,
  X,
} from 'lucide-react'
// Taxonomy only: the catalog records arrive as slim CatalogCard props from the
// server page, so the client bundle never carries the full peptides module.
import {
  BROWSE_SPOTLIGHT,
  CATEGORIES,
  SYNTHESIS_DIFFICULTY_LABEL,
  type SyntheticFeature,
  type SynthesisDifficulty,
} from '@/lib/peptide-taxonomy'
import { approvalFilters, mechanismKey, type DiscoveryFields } from '@/lib/catalog-discovery'
import EvidenceLine from '@/components/EvidenceLine'
import { matchesEvidence, sources, stages, type CatalogEvidence } from '@/lib/catalog-evidence'
import type { CatalogCard as BaseCard } from '@/lib/catalog-card'
import { createCatalogMatcher, normalizeCatalogQuery } from '@/lib/catalog-query'
import OfflineReference from '@/components/OfflineReference'
import { useComparisonSelection } from '@/lib/use-comparison-selection'
import { catalogEntryHref } from '@/lib/catalog-return'

const VIEW_MODE_KEY = 'amp-catalog-view-mode'

const introLink = 'inline-flex min-h-11 items-center gap-1 text-xs font-medium text-accent underline-offset-4 sm:text-sm hover:underline'
type CatalogCard = BaseCard & DiscoveryFields & { evidence: CatalogEvidence }

const filterField = 'min-h-11 w-full min-w-0 rounded-md border border-hairline-strong bg-panel px-2 text-base text-ink sm:text-sm'

// Synthetic-feature facet — derived from the catalog so the chip row stays in
// sync with the data. Ordered by how many peptides carry each feature.
function featureFacets(peptides: CatalogCard[]): SyntheticFeature[] {
  const counts = new Map<SyntheticFeature, number>()
  for (const p of peptides)
    for (const f of p.syntheticFeatures ?? [])
      counts.set(f, (counts.get(f) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f)
}

export interface CatalogStats {
  count: number
  categoryCount: number
  fdaApprovedCount: number
}

const DIFFICULTIES: SynthesisDifficulty[] = ['standard', 'moderate', 'demanding']

const matchesBrowseQuery = createCatalogMatcher(false)

const FILTER_CHANGE = 'amp-catalog-filter-change'

function subscribeToFilters(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  window.addEventListener(FILTER_CHANGE, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(FILTER_CHANGE, onChange)
  }
}

function getFilterSearch() {
  return window.location.search
}

function getServerFilterSearch() {
  return ''
}

function updateFilters(
  changes: Partial<Record<'q' | 'category' | 'synthesis' | 'difficulty' | 'minDa' | 'maxDa' | 'fda' | 'sequence' | 'exact' | 'evidence' | 'phase' | 'area' | 'mechanism', string | null>>,
  history: 'push' | 'replace' = 'push',
) {
  const url = new URL(window.location.href)
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  if (url.href === window.location.href) return

  if (history === 'push') window.history.pushState(null, '', url)
  else window.history.replaceState(null, '', url)
  window.dispatchEvent(new Event(FILTER_CHANGE))
}

export default function CatalogBrowser({
  peptides,
  areas,
  listedSlugs,
  stats,
  referenceUrls,
  partnerExit,
}: {
  /** Every record (text search reaches unlisted entries too). */
  peptides: CatalogCard[]
  areas: { slug: string; label: string }[]
  /** Forward-facing browse set, already in browse-rank order. */
  listedSlugs: string[]
  stats: CatalogStats
  /** Routes the "use offline" control asks the service worker to cache. */
  referenceUrls: string[]
  /** Server-rendered partner footer, passed through so vendor data stays off the client. */
  partnerExit: ReactNode
}) {
  const bySlug = useMemo(() => new Map(peptides.map((p) => [p.slug, p])), [peptides])
  const listed = useMemo(
    () => listedSlugs.flatMap((slug) => bySlug.get(slug) ?? []),
    [listedSlugs, bySlug],
  )
  const FEATURES = useMemo(() => featureFacets(peptides), [peptides])
  const sequenceIndex = useMemo(() => createSequenceIndex(peptides), [peptides])
  const search = useSyncExternalStore(
    subscribeToFilters,
    getFilterSearch,
    getServerFilterSearch,
  )
  const params = new URLSearchParams(search)
  const evidence = sources.find(([key]) => key === params.get('evidence'))
  const phase = stages.find(([key]) => key === params.get('phase'))
  const area = areas.find(item => item.slug === params.get('area'))
  const mechanism = params.get('mechanism') ?? ''
  const term = mechanismKey(mechanism)
  const approval = approvalFilters.find(([key]) => key === params.get('fda'))
  // The discovery panel uses the canonical status, including discontinued approvals.
  const facets = new URLSearchParams(search)
  facets.delete('fda')
  const query = params.get('q') ?? ''
  const category = normalizeCatalogQuery(params.get('category'))
  const active = CATEGORIES.find((c) => c.id === category)?.id ?? null
  const feature = FEATURES.find((f) => f === params.get('synthesis')) ?? null
  const difficulty = DIFFICULTIES.find((d) => d === params.get('difficulty')) ?? null
  // Advanced filters stay closed until asked; a deep link that sets one opens them.
  const advancedCount = [feature, difficulty, params.get('minDa'), params.get('maxDa'), params.get('sequence'), params.get('exact')]
    .filter(Boolean).length
  const [filtersOverride, setFiltersOverride] = useState<boolean | null>(null)
  const filtersOpen = filtersOverride ?? advancedCount > 0
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const knownSlugs = useMemo(() => new Set(bySlug.keys()), [bySlug])
  const { selected, setSelected } = useComparisonSelection(knownSlugs)

  const updateViewMode = useCallback((mode: 'grid' | 'list') => {
    setViewMode(mode)
    try {
      window.localStorage.setItem(VIEW_MODE_KEY, mode)
    } catch {
      /* ignore */
    }
  }, [])

  // Restore the view mode once, after hydration.
  const restored = useLoadOnHydrate(() => {
    try {
      const savedMode = window.localStorage.getItem(VIEW_MODE_KEY)
      if (savedMode === 'grid' || savedMode === 'list') {
        setViewMode(savedMode)
      }
    } catch {
      /* ignore */
    }
  })

  useEffect(() => {
    if (!restored || search !== location.search) return
    const id = history.state?.catalogFocus || location.hash.slice(1)
    if (typeof id !== 'string' || !id.startsWith('result-')) return
    const link = document.getElementById(id)
    if (!link) return
    const frame = requestAnimationFrame(() => {
      link.focus({ preventScroll: true })
      link.scrollIntoView({ block: 'center', behavior: 'instant' })
      history.replaceState({ ...history.state, catalogFocus: null }, '', location.hash === '#' + id ? location.pathname + location.search : location.href)
    })
    return () => cancelAnimationFrame(frame)
  }, [restored, search])

  // Spoken by the status region below: the compare bar appears at the end of
  // the page, so screen-reader users hear each change where they made it.
  const [compareNote, setCompareNote] = useState('')

  const toggleSelected = useCallback(
    (slug: string) => {
      const name = bySlug.get(slug)?.name ?? slug
      if (selected.includes(slug)) {
        const next = selected.filter((s) => s !== slug)
        setSelected(next)
        setCompareNote(`${name} removed from comparison. ${next.length} of ${MAX_COMPARE} selected.`)
      } else if (selected.length < MAX_COMPARE) {
        setSelected([...selected, slug])
        setCompareNote(
          `${name} added to comparison. ${selected.length + 1} of ${MAX_COMPARE} selected.` +
            (selected.length + 1 >= 2 ? ' The Compare link is in the comparison bar at the end of the page.' : ''),
        )
      }
    },
    [bySlug, selected, setSelected],
  )

  const clearSelected = useCallback(() => {
    setSelected([])
    setCompareNote('Comparison cleared.')
  }, [setSelected])

  const exact = params.get('exact') === '1'
  const hits = searchSequences(sequenceIndex, query, exact ? 0 : 1)
  const q = normalizeCatalogQuery(query)
  // Browse (no query) shows the curated, listed set. A text query searches
  // the full catalog so unlisted entries stay findable by name/alias.
  const source = q ? peptides : listed
  const filtered = source.filter((p) => {
    if (!matchesEvidence(p.evidence, evidence?.[0] ?? null, phase?.[0] ?? null)) return false
    if (active && !p.categories.includes(active)) return false
    if (feature && !(p.syntheticFeatures ?? []).includes(feature)) return false
    if (area && !p.areas.includes(area.slug)) return false
    if (term && !p.mechanism.includes(term)) return false
    if (approval && p.approval !== approval[0]) return false
    if (!matchesFacets(p, facets)) return false
    if (!q) return true
    return hits.has(p.slug) || matchesBrowseQuery(p, q)
  })

  function clearFilters() {
    updateFilters({ q: null, category: null, synthesis: null, minDa: null, maxDa: null, fda: null, sequence: null, exact: null, difficulty: null, evidence: null, phase: null, area: null, mechanism: null })
  }

  const chips = [
    ['q', query.trim() && `Search “${query}”`],
    ['category', CATEGORIES.find(c => c.id === active)?.label],
    ['synthesis', feature],
    ['difficulty', difficulty && SYNTHESIS_DIFFICULTY_LABEL[difficulty] + ' synthesis'],
    ['minDa', params.get('minDa') && `Min ${params.get('minDa')} Da`],
    ['maxDa', params.get('maxDa') && `Max ${params.get('maxDa')} Da`],
    ['sequence', params.get('sequence') && `Sequence listed: ${params.get('sequence')}`],
    ['area', area?.label],
    ['mechanism', mechanism.trim() && `Mechanism “${mechanism.trim()}”`],
    ['fda', approval?.[1]],
    ['evidence', evidence?.[1]],
    ['phase', phase?.[1]],
    ['exact', exact && 'Exact motif'],
  ] as const
  const hasFilters = chips.some(([, label]) => label)
  const groups = area || term || approval || phase || evidence
    ? [{ label: 'Matching compounds', items: filtered }]
    : groupBrowse(filtered)
  const atCap = selected.length >= MAX_COMPARE

  return (
    <div className="min-h-screen bg-surface text-ink">
      <section className="border-b border-hairline bg-wash px-4 md:px-10">
        <div className="mx-auto grid max-w-6xl gap-y-4 pt-6 pb-3 sm:pt-9 sm:pb-5 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-x-8">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-h1 xl:text-5xl">
              Research peptide catalog
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-pretty text-ink-muted sm:text-base">
              Explore mechanisms, sequences, structures, research areas, and their sources.
            </p>
          </div>
          <dl className="grid grid-cols-[0.8fr_1fr_auto] divide-x divide-hairline-strong sm:flex">
            {([
              [stats.count, 'entries'],
              [stats.categoryCount, 'categories'],
              [stats.fdaApprovedCount, 'FDA-approved'],
            ] as const).map(([value, label]) => (
              <div key={label} className="flex flex-col px-3 first:pl-0 last:pr-0 sm:px-6">
                <dt className="order-last text-xs text-ink-muted sm:text-sm">{label}</dt>
                <dd className="font-serif text-2xl leading-none font-semibold text-action tabular-nums sm:text-4xl">{value}</dd>
              </div>
            ))}
          </dl>
          <nav aria-label="Catalog tools" className="flex flex-wrap justify-between gap-x-2 sm:justify-start sm:gap-x-7 lg:col-span-2">
            <Link href="/catalog/compare" className={introLink}>Compare <ArrowRight aria-hidden="true" className="hidden size-4 sm:block" /></Link>
            <Link href="/workspace" className={introLink}>Workspace</Link>
            <Link href="/compounds" className={introLink}>Compound search</Link>
          </nav>
        </div>
      </section>

      <section className="border-b border-hairline bg-surface px-4 md:sticky md:top-[var(--app-header-h,61px)] md:z-30 md:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-[1fr_auto] items-center gap-2 py-3 sm:gap-3 md:grid-cols-[1fr_auto_auto] xl:grid-cols-[1fr_auto] xl:pb-1">
            <div className="relative col-span-2 min-w-0 md:col-span-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 sm:left-4 -translate-y-1/2 text-accent" />
              <input
                type="search"
                value={query}
                onChange={(e) => updateFilters({ q: e.target.value || null })}
                aria-label="Search name, alias, or sequence"
                placeholder="Name, alias, or sequence"
                className="min-h-12 w-full rounded-md border border-ink-muted bg-panel pl-10 pr-10 text-base sm:pl-12 sm:pr-11 text-ink placeholder:text-ink-subtle focus:border-accent focus:ring-1 focus:ring-accent [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  onClick={() => updateFilters({ q: null })}
                  aria-label="Clear search"
                  className="absolute right-0 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center text-ink-subtle hover:text-ink"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
            </div>
            <select
              aria-label="Category"
              className={filterField + ' md:max-w-52 xl:hidden'}
              value={active ?? ''}
              onChange={(e) => updateFilters({ category: e.target.value || null })}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls={filtersOpen ? 'catalog-filters' : undefined}
              onClick={() => setFiltersOverride(!filtersOpen)}
              className={
                'inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors sm:min-h-12 ' +
                (filtersOpen ? 'border-accent bg-accent text-surface' : 'border-hairline-strong bg-wash text-ink hover:border-accent hover:text-accent')
              }
            >
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              Filters{advancedCount > 0 ? ` (${advancedCount})` : ''}
            </button>
          </div>

          <div role="group" aria-label="Category" className="hidden justify-between gap-3 overflow-x-auto whitespace-nowrap xl:flex">
            <Tab active={active === null} onClick={() => updateFilters({ category: null })}>All</Tab>
            {CATEGORIES.map((c) => (
              <Tab key={c.id} active={active === c.id} onClick={() => updateFilters({ category: c.id })}>
                {c.label}
              </Tab>
            ))}
          </div>
          {filtersOpen && (
            <fieldset id="catalog-filters" className="grid min-w-0 grid-cols-2 gap-3 border-t border-hairline py-4 text-sm font-medium text-ink-muted sm:grid-cols-3 md:max-h-[35dvh] md:overflow-y-auto md:px-1 lg:grid-cols-4">
              <legend className="sr-only">Sequence, biochemical and synthesis filters</legend>
              {(['minDa', 'maxDa'] as const).map((k) => (
                <label key={k} className="grid grid-cols-1 content-end gap-1">
                  {k === 'minDa' ? 'Minimum' : 'Maximum'} mass (Da)
                  <input type="number" min="0" step="any" value={params.get(k) ?? ''}
                    onChange={(e) => updateFilters({ [k]: e.target.value }, 'replace')} className={filterField} />
                </label>
              ))}
              <label className="grid grid-cols-1 content-end gap-1">
                Sequence listed
                <select className={filterField} value={params.get('sequence') ?? ''} onChange={e => updateFilters({ sequence: e.target.value })}>
                  <option value="">Any</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </label>
              <label className="grid grid-cols-1 content-end gap-1">
                Synthesis difficulty
                <select className={filterField} value={difficulty ?? ''} onChange={(e) => updateFilters({ difficulty: e.target.value })}>
                  <option value="">Any</option>
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{SYNTHESIS_DIFFICULTY_LABEL[d]}</option>)}
                </select>
              </label>
              <label className="grid grid-cols-1 content-end gap-1">
                Synthetic feature
                <select className={filterField} value={feature ?? ''} onChange={(e) => updateFilters({ synthesis: e.target.value })}>
                  <option value="">Any feature</option>
                  {FEATURES.map((f) => <option key={f}>{f}</option>)}
                </select>
              </label>
              <label className="col-span-2 flex min-h-11 items-center gap-2 self-end sm:col-span-1">
                <input type="checkbox" checked={exact} onChange={(e) => updateFilters({ exact: e.target.checked ? '1' : null })} className="size-4 accent-accent" />
                Exact motif only
              </label>
            </fieldset>
          )}
        </div>
      </section>

      {/* ── Results toolbar ── */}
      <section className="px-4 pt-3 md:px-10">
        <div className="mx-auto max-w-6xl">
          <section aria-labelledby="discovery-title" className="mb-4 border-t-2 border-accent bg-wash p-4 sm:px-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="discovery-title" className="font-serif text-xl font-medium text-ink">Explore the research</h2>
              {area && <Link href={`/research-areas/${area.slug}`} className="text-sm font-medium text-accent underline underline-offset-4">Read the area guide</Link>}
            </div>
            <div className="grid grid-cols-1 gap-3 min-[375px]:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr_1fr]">
              <label className="grid min-w-0 gap-1 text-sm font-medium text-ink min-[375px]:col-span-2 lg:col-span-1">
                Research area
                <select className={filterField} value={area?.slug ?? ''} onChange={e => updateFilters({ area: e.target.value })}>
                  <option value="">All areas</option>
                  {areas.map(item => <option key={item.slug} value={item.slug}>{item.label}</option>)}
                </select>
              </label>
              <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
                Mechanism
                <input className={filterField} list="mechanism-examples" placeholder="e.g. GLP-1" value={mechanism}
                  onChange={e => updateFilters({ mechanism: e.target.value }, 'replace')} />
                <datalist id="mechanism-examples">
                  {['GLP-1', 'GHRH', 'GHS-R1a', 'Amylin', 'Melanocortin', 'Collagen', 'VEGF', 'AMPK', 'GABA'].map(name => <option key={name} value={name} />)}
                </datalist>
              </label>
              <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
                US status
                <select className={filterField} value={approval?.[0] ?? ''} onChange={e => updateFilters({ fda: e.target.value })}>
                  <option value="">All statuses</option>
                  {approvalFilters.filter(([key]) => peptides.some(p => p.approval === key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
                Evidence source
                <select className={filterField} value={evidence?.[0] ?? ''} onChange={e => updateFilters({ evidence: e.target.value })}>
                  <option value="">All sources</option>
                  {sources.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="grid min-w-0 gap-1 text-sm font-medium text-ink">
                Highest listed phase
                <select className={filterField} value={phase?.[0] ?? ''} onChange={e => updateFilters({ phase: e.target.value })}>
                  <option value="">All phases</option>
                  {stages.filter(([key]) => peptides.some(p => p.evidence.stage === key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Mechanism searches include hypotheses. The highest phase in saved ClinicalTrials.gov records does not establish efficacy or FDA approval.
            </p>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
            <div className="flex min-w-0 flex-wrap items-center gap-2 tabular-nums">
              <span role="status" className="font-medium text-ink">{filtered.length} {hasFilters ? (filtered.length === 1 ? 'result' : 'results') : (filtered.length === 1 ? 'peptide' : 'peptides')}</span>
              {chips.map(([key, label]) => label && <button key={key} type="button"
                aria-label={`Remove filter: ${label}`} onClick={() => updateFilters({ [key]: null })}
                className="inline-flex max-w-full items-center gap-1 min-h-9 rounded-md border border-accent/30 bg-accent/5 px-2 text-sm text-accent">
                <span className="truncate">{label}</span><X aria-hidden className="h-3 w-3 shrink-0" />
              </button>)}
            </div>
            <div className="flex items-center gap-3">
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="min-h-10 text-accent hover:underline"
                >
                  Clear filters
                </button>
              )}
              <div
                role="group"
                aria-label="View mode"
                className="inline-flex items-center rounded-lg border border-hairline bg-fill p-0.5"
              >
                <button
                  type="button"
                  onClick={() => updateViewMode('grid')}
                  aria-pressed={viewMode === 'grid'}
                  aria-label="Grid view"
                  className={
                    'inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors ' +
                    (viewMode === 'grid'
                      ? 'bg-accent/15 text-accent'
                      : 'text-ink-subtle hover:text-ink')
                  }
                >
                  <LayoutGrid className="size-4" />
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => updateViewMode('list')}
                  aria-pressed={viewMode === 'list'}
                  aria-label="Table view"
                  className={
                    'inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors ' +
                    (viewMode === 'list'
                      ? 'bg-accent/15 text-accent'
                      : 'text-ink-subtle hover:text-ink')
                  }
                >
                  <Table2 className="size-4" />
                  Table
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Grid ── */}
      <section
        className={
          selected.length > 0
            ? 'px-4 pb-28 pt-3 md:px-10'
            : 'px-4 pb-12 pt-3 md:px-10'
        }
      >
        <div className="mx-auto max-w-6xl">
          {active && (
            <Link
              href={`/catalog/category/${active}`}
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-accent/15 bg-accent/[0.04] px-4 py-3 transition-colors hover:border-accent/30 hover:bg-accent/[0.07]"
            >
              <span className="text-sm text-ink/65">
                Read the full{' '}
                <span className="font-semibold text-accent">
                  {CATEGORIES.find((c) => c.id === active)?.label}
                </span>{' '}
                research guide — mechanisms, themes & FAQ
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-accent" />
            </Link>
          )}

          {filtered.length === 0 ? (
            <EmptyState query={query.trim()} onClear={clearFilters} />
          ) : (
            <div className="space-y-10">
              {groups.map((group) => {
                const cat = CATEGORIES.find((c) => c.label === group.label)
                return (
                  <div key={group.label}>
                    <div className="mb-3 flex items-baseline gap-2 border-b-2 border-ink pb-2">
                      <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-h2">
                        {group.label}
                      </h2>
                      <span className="shrink-0 text-xs tabular-nums text-ink-muted sm:text-sm">
                        {group.items.length} {group.items.length === 1 ? 'entry' : 'entries'}
                      </span>
                      <span className="flex-1" />
                      {cat && (
                        <Link
                          href={`/catalog/category/${cat.id}`}
                          className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                        >
                          Guide
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                    {viewMode === 'grid' ? (
                      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {group.items.map((p) => {
                          const isSelected = selected.includes(p.slug)
                          return (
                            <PeptideItem
                              key={p.slug}
                              hit={hits.get(p.slug)}
                              href={catalogEntryHref(p.slug, search)}
                              peptide={p}
                              selected={isSelected}
                              disableAdd={atCap && !isSelected}
                              onToggle={() => toggleSelected(p.slug)}
                            />
                          )
                        })}
                      </ul>
                    ) : (
                      <div className="relative overflow-x-auto">
                      <table className="w-full min-w-[50rem] border-collapse text-left text-sm">
                        <caption className="sr-only">{group.label}</caption>
                        <thead>
                          <tr className="bg-wash text-micro text-ink-muted">
                            <th scope="col" className="py-2 pr-4 pl-2 font-medium">Peptide</th>
                            <th scope="col" className="py-2 pr-4 font-medium">Category</th>
                            <th scope="col" className="py-2 pr-4 text-right font-medium">Mass (Da)</th>
                            <th scope="col" className="py-2 pr-4 text-right font-medium">Length (aa)</th>
                            <th scope="col" className="py-2 pr-4 font-medium">Evidence</th>
                            <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                            <th scope="col" className="py-2 font-medium"><span className="sr-only">Compare</span></th>
                          </tr>
                        </thead>
                        <tbody>
                        {group.items.map((p) => {
                          const isSelected = selected.includes(p.slug)
                          return (
                            <PeptideTableRow
                              key={p.slug}
                              hit={hits.get(p.slug)}
                              href={catalogEntryHref(p.slug, search)}
                              peptide={p}
                              selected={isSelected}
                              disableAdd={atCap && !isSelected}
                              onToggle={() => toggleSelected(p.slug)}
                            />
                          )
                        })}
                        </tbody>
                      </table>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          <div className="mt-14 border-t border-hairline pt-10">
            <OfflineReference urls={referenceUrls} />
            {partnerExit}
          </div>
        </div>
      </section>

      <p role="status" className="sr-only">
        {compareNote}
      </p>
      <CompareBar
        selected={selected}
        bySlug={bySlug}
        onRemove={toggleSelected}
        onClear={clearSelected}
      />
    </div>
  )
}

const SPOTLIGHT = new Set<string>(BROWSE_SPOTLIGHT)

function groupBrowse(list: CatalogCard[]): { label: string; items: CatalogCard[] }[] {
  const groups = new Map<string, CatalogCard[]>()
  for (const peptide of list) {
    const label = SPOTLIGHT.has(peptide.slug)
      ? 'Commonly studied'
      : (CATEGORIES.find((c) => c.id === peptide.categories[0])?.label ?? 'Other')
    const items = groups.get(label)
    if (items) items.push(peptide)
    else groups.set(label, [peptide])
  }
  return Array.from(groups, ([label, items]) => ({ label, items }))
}

function resultLinkProps(slug: string, href: string) {
  const id = 'result-' + slug
  return { id, href, onNavigate: () => history.replaceState({ ...history.state, catalogFocus: id }, '') }
}

function metaLine(peptide: CatalogCard): string {
  const { count } = catalogStructure(peptide)
  return [
    peptide.molecularWeight != null ? `${peptide.molecularWeight.toLocaleString('en-US', { maximumFractionDigits: 2 })} Da` : null,
    count ? `${count} aa` : null,
  ].filter(Boolean).join(' · ')
}

type RowProps = {
  href: string
  hit?: MotifHit
  peptide: CatalogCard
  selected: boolean
  disableAdd: boolean
  onToggle: () => void
}

function CompareToggle({ peptide, selected, disableAdd, onToggle }: Omit<RowProps, 'href' | 'hit'>) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disableAdd}
      aria-pressed={selected}
      // Starts with the visible word so voice control can target it; aria-pressed
      // carries whether the peptide is already in the comparison.
      aria-label={disableAdd ? `Compare ${peptide.name} (comparison full, max ${MAX_COMPARE})` : `Compare ${peptide.name}`}
      className={
        'relative z-20 inline-flex min-h-11 shrink-0 items-center gap-1 px-1 text-sm font-medium transition-colors ' +
        (disableAdd ? 'cursor-not-allowed text-ink-subtle' : 'text-accent hover:underline')
      }
    >
      {selected ? <Check aria-hidden="true" className="size-3.5" /> : <Plus aria-hidden="true" className="size-3.5" />}
      Compare
    </button>
  )
}

function CatalogThumbnail({ slug }: { slug: string }) {
  if (hasAtlasFigures(slug)) {
    return <Image unoptimized src={`${atlasPath(slug)}/${slug}-thumb.svg`} width={52} height={52} alt="" className="size-12 shrink-0 rounded-sm border border-hairline sm:size-[52px]" />
  }
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 32 44" className="h-11 w-8 shrink-0" style={{ color: vialColor(slug) }}>
      <use href="#catalog-vial" />
    </svg>
  )
}

function PeptideItem({ href, hit, peptide, selected, disableAdd, onToggle }: RowProps) {
  return (
    <li className={
      'relative flex min-w-0 flex-col rounded-sm border px-4 pt-4 transition-colors ' +
      (selected ? 'border-accent bg-accent/5' : 'border-hairline bg-panel hover:border-accent')
    }>
      <div className="flex items-start gap-3">
        <CatalogThumbnail slug={peptide.slug} />
        <div className="min-w-0 flex-1 wrap-anywhere">
          <h3 className="font-serif text-[1.375rem] leading-tight font-semibold">
            <Link
              {...resultLinkProps(peptide.slug, href)}
              aria-label={`View ${peptide.name}`}
              aria-describedby={hit ? `motif-${peptide.slug}` : undefined}
              className="group inline-flex items-center gap-2 text-ink hover:text-accent after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
            >
              {peptide.name}
              <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
            </Link>
          </h3>
          {peptide.aliases?.[0] && <p className="text-xs text-ink-muted">aka {peptide.aliases[0]}</p>}
          <MotifSnippet hit={hit} descriptionId={`motif-${peptide.slug}`} />
        </div>
      </div>
      <p className="mt-2 mb-3 line-clamp-2 text-sm leading-relaxed text-ink-muted">{peptide.shortDescription}</p>
      <div className="mt-auto border-y border-hairline bg-wash px-2 py-2.5">
        <EvidenceLine record={peptide.evidence} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="py-2 text-xs text-ink-muted">
          <p className="font-scientific font-medium text-ink tabular-nums">{metaLine(peptide)}</p>
          <p className="flex flex-wrap gap-x-2">
            {CATEGORIES.find((c) => c.id === peptide.categories[0])?.label}
            {peptide.approval === 'discontinued' && <span>Approved, discontinued</span>}
            {peptide.approval === 'yes' && <span className="font-medium text-accent">FDA-approved</span>}
          </p>
        </div>
        <CompareToggle peptide={peptide} selected={selected} disableAdd={disableAdd} onToggle={onToggle} />
      </div>
    </li>
  )
}

function PeptideTableRow({ href, hit, peptide, selected, disableAdd, onToggle }: RowProps) {
  const { count } = catalogStructure(peptide)
  return (
    <tr className={selected ? 'border-t border-accent bg-accent/5' : 'border-t border-hairline hover:bg-wash'}>
      <th scope="row" className="py-2 pr-4 pl-2 text-left font-normal">
        <Link
          {...resultLinkProps(peptide.slug, href)}
          aria-label={`View ${peptide.name}`}
          aria-describedby={hit ? `motif-${peptide.slug}` : undefined}
          className="inline-flex min-h-6 items-center gap-2 font-semibold text-ink hover:text-accent hover:underline"
        >
          {hasAtlasFigures(peptide.slug) && <CatalogThumbnail slug={peptide.slug} />}
          {peptide.name}
        </Link>
        {peptide.aliases?.[0] && <span className="block text-xs text-ink-muted">aka {peptide.aliases[0]}</span>}
        <MotifSnippet hit={hit} descriptionId={`motif-${peptide.slug}`} />
      </th>
      <td className="py-3 pr-4 text-ink-muted">{CATEGORIES.find((c) => c.id === peptide.categories[0])?.label ?? '—'}</td>
      <td className="py-3 pr-4 text-right font-scientific tabular-nums">
        {peptide.molecularWeight != null ? peptide.molecularWeight.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'}
      </td>
      <td className="py-3 pr-4 text-right font-scientific tabular-nums">{count || '—'}</td>
      <td className="py-3 pr-4"><EvidenceLine record={peptide.evidence} /></td>
      <td className="py-3 pr-4">
        {peptide.approval === 'yes' ? <span className="font-semibold text-accent">FDA</span> : <span className="text-ink-muted">{approvalFilters.find(([key]) => key === peptide.approval)?.[1]}</span>}
      </td>
      <td className="py-1 text-right">
        <CompareToggle peptide={peptide} selected={selected} disableAdd={disableAdd} onToggle={onToggle} />
      </td>
    </tr>
  )
}

function CompareBar({
  selected,
  bySlug,
  onRemove,
  onClear,
}: {
  selected: string[]
  bySlug: Map<string, CatalogCard>
  onRemove: (slug: string) => void
  onClear: () => void
}) {
  if (selected.length === 0) return null
  const canCompare = selected.length >= 2
  const peptides = selected
    .map((s) => bySlug.get(s))
    .filter((p): p is CatalogCard => Boolean(p))

  return (
    <section
      aria-label="Comparison"
      className="fixed inset-x-0 bottom-[var(--research-banner-height,0px)] z-40 max-h-[calc(100dvh-var(--research-banner-height,0px))] overflow-y-auto border-t border-hairline bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      {canCompare && <details className="mx-auto max-h-[45dvh] max-w-6xl overflow-auto px-4 md:px-10">
        <summary className="w-fit cursor-pointer py-2 text-xs font-medium text-accent">Preview selected profiles</summary>
        <ComparisonProfiles peptides={peptides} />
      </details>}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 md:px-10">
        <div className="flex items-center gap-2 text-xs text-ink-subtle">
          <GitCompareArrows className="h-4 w-4 text-accent" />
          <span className="font-medium text-ink">
            Compare ({selected.length}/{MAX_COMPARE})
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {peptides.map((p) => (
            <span
              key={p.slug}
              className="inline-flex items-center gap-1 rounded-full border border-hairline py-0.5 pl-3 pr-1 text-xs text-ink"
            >
              {p.name}
              <button
                type="button"
                onClick={() => onRemove(p.slug)}
                aria-label={`Remove ${p.name}`}
                className="inline-flex size-6 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink"
              >
                <X aria-hidden="true" className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-11 items-center px-3 text-sm text-ink-muted transition-colors hover:text-ink"
          >
            Clear
          </button>
          {canCompare ? (
            <Link
              href={comparisonHref(selected)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-5 text-sm font-semibold text-surface transition-opacity hover:opacity-90"
            >
              Compare {selected.length} compounds
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span
              aria-disabled
              className="inline-flex min-h-11 cursor-not-allowed items-center rounded-full border border-hairline px-5 text-sm font-medium text-ink-muted"
              title="Select at least 2 peptides to compare"
            >
              Compare
            </span>
          )}
        </div>
      </div>
    </section>
  )
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        'inline-flex min-h-11 shrink-0 items-center border-b-2 text-sm transition-colors ' +
        (active ? 'border-accent font-semibold text-accent' : 'border-transparent text-ink-muted hover:text-ink')
      }
    >
      {children}
    </button>
  )
}

function EmptyState({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-hairline bg-fill px-6 py-12 text-center">
      <p className="break-words text-sm font-medium text-ink">
        {query ? `No results for “${query}”` : 'No peptides match these filters.'}
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-3 rounded-lg border border-hairline-strong px-4 py-2 text-sm text-accent hover:bg-fill-strong"
        >
        Reset all filters
        </button>
    </div>
  )
}
