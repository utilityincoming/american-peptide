'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, Search } from 'lucide-react'
import { stages } from '@/lib/catalog-evidence'
import CatalogFloor from '@/components/CatalogFloor'
import AtlasHeader, { FloorOptions } from '../AtlasHeader'
import CopyComparison from '@/components/CopyComparison'
import { galleryComparisonHref, galleryHref, galleryPath, galleryView } from '@/lib/map-gallery'
import { mapHref, mapPair, mapPath } from '@/lib/map-comparison'
import { pushAtlasView, useAtlasSearch, useScrollMemory } from '../use-atlas-search'
import { entries as structures, pairHref } from '../structures/models'
import { returnHref } from '@/lib/return-trail'
import JumpRail from '@/components/MonographJumpRail'
import { comparisonHref } from '@/lib/comparison-ids'
import { mapSummary, phase, type Molecule } from '@/lib/map-summary'
import { relatedMaps } from '@/lib/map-guides'
import MapSources from '../MapSources'
import LinkedMaps from '../LinkedMaps'
import SelectedPapers, { type Papers } from './SelectedPapers'
import ComparisonSheet from './ComparisonSheet'

const lanes = ['A', 'B']
// Library state lives in the URL beside the pair, so Back, reload and a shared link all
// restore it. The gallery hand-off already uses q and floor, hence the lib- prefix.
const libraryKeys = ['lane', 'lib-q', 'lib-floor', 'lib-phase'] as const
const sections = [
  { id: 'maps', label: 'Maps' }, { id: 'selected-papers', label: 'Study context' },
  { id: 'related', label: 'Related' }, { id: 'library', label: 'Structure library' },
]
const select = 'min-h-11 min-w-0 rounded-md border border-hairline-strong bg-panel px-2 text-sm text-ink'

export default function PairExplorer({ entries, areas, papers }: {
  entries: Molecule[]
  areas: { slug: string }[]
  papers: Papers
}) {
  const search = useAtlasSearch()
  const params = new URLSearchParams(search)
  const ids = mapPair(params.get('ids'))
  const gallery = params.get('from') === 'gallery' ? { ...galleryView(search, areas), ids } : null
  const href = mapHref(ids)
  const lane = params.get('lane') === 'a' ? 0 : 1
  const floor = params.get('lib-floor') ?? ''
  const filter = params.get('lib-phase') ?? ''
  const query = params.get('lib-q') ?? ''
  const here = mapPath + search
  useScrollMemory()

  function keepLibrary(next: string, changes: Partial<Record<typeof libraryKeys[number], string>> = {}) {
    const url = new URL(next, location.origin)
    for (const key of libraryKeys) {
      const value = key in changes ? changes[key] : params.get(key)
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    return url.pathname + url.search
  }

  function setLibrary(changes: Partial<Record<typeof libraryKeys[number], string>>) {
    pushAtlasView(keepLibrary(here, changes), true)
  }
  const pair = ids.map(id => entries.find(entry => entry.slug === id)!)
  const matches = entries.filter(m => (!floor || m.floor === floor) && (!filter || m.evidence.stage === filter)
    && (m.name + ' ' + m.slug).toLowerCase().includes(query.trim().toLowerCase()))
  const summary = mapSummary(pair)
  const suggestions = pair.flatMap((m, i) => relatedMaps(m.slug)
    .filter(({ id }) => !ids.includes(id))
    .slice(0, 2)
    .map(({ label, id }) => ({ label, first: m, second: entries.find(entry => entry.slug === id)!, lane: 1 - i })))

  const hasPapers = pair.some(m => papers[m.slug])
  const hasRelated = suggestions.length > 0
  const jump = sections.filter(({ id }) =>
    (id !== 'selected-papers' || hasPapers) && (id !== 'related' || hasRelated))

  function changePair(next: string[]) {
    pushAtlasView(keepLibrary(gallery ? galleryComparisonHref({ ...gallery, ids: next }) : mapHref(next)))
  }

  function choose(i: number, slug: string) {
    if (ids.includes(slug)) return
    changePair(ids.map((id, index) => index === i ? slug : id))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-9">
      <AtlasHeader title="Compare molecular maps" count={entries.length}>
        <div className="flex max-w-full flex-wrap items-center gap-3 rounded-lg bg-surface p-2 text-ink">
          {gallery && <Link href={galleryHref(gallery)} className="reference-link">Back to results</Link>}
          <ComparisonSheet key={href + '-sheet'} pair={pair} href={href} />
          <div key={href} className="max-w-full rounded-md border border-hairline-strong bg-panel px-3 text-sm font-medium text-accent">
            <CopyComparison href={href} subject="map comparison" />
          </div>
          {ids.every(id => structures.some(entry => entry.slug === id)) && (
            <Link className="reference-link" href={pairHref(ids)} prefetch={false}>Compare in 3D →</Link>
          )}
          <Link className="reference-button" href={comparisonHref(ids)}>Compare evidence <ArrowUpRight size={17} /></Link>
        </div>
      </AtlasHeader>
      <div className="sticky top-[var(--app-header-h,61px)] z-20 -mx-4 mb-3 flex h-12 items-center justify-between gap-3 border-b border-hairline bg-surface px-4 sm:-mx-8 sm:px-8">
        <span className="min-w-0 truncate font-serif text-base lg:shrink-0">{pair[0].name} vs {pair[1].name}</span>
        <div className="lg:hidden"><JumpRail sections={jump} compact label="On this comparison" summary="Jump to" /></div>
        <div className="hidden min-w-0 lg:block"><JumpRail sections={jump} inline label="On this comparison" /></div>
      </div>
      <section id="maps" tabIndex={-1} aria-label="Molecular maps" className="scroll-mt-32 overflow-clip rounded-xl border border-hairline-strong">
        <LinkedMaps entries={entries} pair={pair} onChange={changePair} />
        <div className="sticky top-[calc(var(--app-header-h,61px)+3rem)] z-10 grid grid-cols-2 divide-x divide-hairline bg-panel text-ink">
          {pair.map((m, i) => (
            <h2 key={m.slug} className="flex min-w-0 items-center gap-2 px-3 py-3 font-serif text-lg font-semibold wrap-anywhere sm:px-6 sm:text-2xl">
              <span className="font-sans text-xs text-[var(--hue-mint)]">{lanes[i]}</span>
              <Link href={returnHref('/catalog/' + m.slug, here)} className="inline-flex min-h-11 items-center gap-1 hover:underline">{m.name} <ArrowUpRight aria-hidden className="inline size-4" /></Link>
            </h2>
          ))}
        </div>
        <div className="grid grid-cols-2 divide-x divide-hairline-strong bg-panel">
          {pair.map(m => (
            <article key={m.slug} aria-label={m.name} className="row-span-6 grid min-w-0 grid-rows-subgrid gap-y-3 p-3 sm:p-6">
              <p className="font-scientific text-xs break-all text-ink-muted sm:text-sm">{m.formula}</p>
              <div className="text-lg font-semibold tabular-nums sm:text-2xl">
                {m.mass} Da
                <div aria-hidden className="mt-2 h-1.5 bg-fill-strong"><div className="h-full bg-accent" style={{ width: 100 * m.mass / Math.max(...pair.map(item => item.mass)) + '%' }} /></div>
              </div>
              <div><CatalogFloor floor={m.floor} /></div>
              <div>
                <p className="text-sm font-semibold">{phase(m)}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">{m.evidence.studies} registered · {m.evidence.citations} citations</p>
              </div>
              <p className="text-sm"><span className="block text-xs text-ink-muted">US status</span>{m.approval}</p>
              <MapSources entry={m} />
            </article>
          ))}
        </div>
        <div className="reference-panel" aria-live="polite">
          <p className="mb-1 text-xs font-semibold text-accent">Research use only</p>
          <ul className="mb-2 flex flex-wrap gap-2 text-xs font-semibold text-ink">
            {pair[0].floor !== pair[1].floor && <li className="rounded bg-panel px-2 py-1">Evidence floors differ</li>}
            {pair[0].approval !== pair[1].approval && <li className="rounded bg-panel px-2 py-1">US statuses differ</li>}
            {phase(pair[0]) !== phase(pair[1]) && <li className="rounded bg-panel px-2 py-1">Registry phases differ</li>}
          </ul>
          <strong>{summary.mass}</strong>
          <p className="mt-2 tabular-nums">{summary.formula}</p>
          <p className="mt-1 tabular-nums">{summary.coverage}</p>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">Mass bars share a linear scale. Counts cover saved records only. The highest phase in saved registry records does not establish efficacy or approval.</p>
        </div>
      </section>

      <SelectedPapers pair={pair} papers={papers} from={here} />

      {suggestions.length > 0 && (
        <section id="related" aria-label="Related comparisons" className="mt-6 scroll-mt-32">
          <h2 className="font-serif text-2xl font-semibold">Related comparisons</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {suggestions.map(({ first, second, label, lane }) => (
              <button key={first.slug + second.slug} className="rounded-md border border-hairline bg-panel p-3 text-left hover:border-accent" onClick={() => {
                choose(lane, second.slug)
                document.getElementById('maps')?.focus()
              }}>
                <span className="block text-xs text-ink-muted">{label}</span>
                <span className="font-semibold text-accent">{lane ? first.name : second.name} vs {lane ? second.name : first.name} ↑</span>
              </button>
            ))}
          </div>
        </section>
      )}


      <section id="library" aria-label="Structure library" className="mt-9 scroll-mt-32">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-3xl font-semibold">Structure library</h2>
          <Link href={gallery ? galleryHref(gallery) : galleryPath} className="reference-link">Molecular gallery</Link>
          <div className="flex items-center gap-2 text-sm">Replace {lanes.map((label, i) => <button key={label} aria-pressed={lane === i} onClick={() => setLibrary({ lane: i ? '' : 'a' })} className="reference-link min-h-11 aria-pressed:bg-ink aria-pressed:text-surface">Map {label}</button>)}</div>
        </div>
        <div className="my-4 flex flex-wrap items-center gap-3">
          <label className={select + ' flex min-w-0 flex-auto items-center gap-2'}><Search size={18} /><input aria-label="Search structures" type="search" placeholder="Find a compound" className="min-h-11 min-w-0 flex-1" value={query} maxLength={100} onChange={e => setLibrary({ 'lib-q': e.target.value })} /></label>
          <select aria-label="Evidence floor" className={select} value={floor} onChange={e => setLibrary({ 'lib-floor': e.target.value })}>
            <FloorOptions />
          </select>
          <select aria-label="Highest registered phase" className={select} value={filter} onChange={e => setLibrary({ 'lib-phase': e.target.value })}>
            <option value="">All study phases</option>
            {stages.map(([key, label]) => <option key={key} value={key}>{label} ({entries.filter(m => m.evidence.stage === key).length})</option>)}
          </select>
          <span role="status" className="text-sm text-ink-muted">{matches.length} of {entries.length}</span>
        </div>
        {!matches.length && <button className="reference-link" onClick={() => setLibrary({ 'lib-q': '', 'lib-floor': '', 'lib-phase': '' })}>Clear filters</button>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {matches.map(m => (
            <button key={m.slug} disabled={ids.includes(m.slug)} onClick={() => {
              choose(lane, m.slug)
              const maps = document.getElementById('maps')
              maps?.focus({ preventScroll: true })
              maps?.scrollIntoView()
            }} className="flex flex-col items-start gap-1 border-t-2 border-accent bg-wash p-3 text-left hover:bg-fill-strong disabled:border-ink">
              <Image width={100} height={100} alt="" className="mb-2 w-full bg-[#fffcf4] object-contain" style={{ height: 132 }} src={m.path + '-thumb.svg'} unoptimized />
              <span className="font-serif text-base font-semibold wrap-anywhere">{m.name}</span>
              <CatalogFloor floor={m.floor} />
              <span className="text-xs text-ink-muted">{phase(m)}</span>
              <span className="mt-auto pt-2 text-xs font-medium text-accent">{ids.includes(m.slug) ? 'Selected · ' + lanes[ids.indexOf(m.slug)] : 'Use for ' + lanes[lane] + ' ↑'}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
