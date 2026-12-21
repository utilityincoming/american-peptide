'use client'

import { useDeferredValue, useState } from 'react'
import MapPreview from '../MapPreview'
import LazyMapViewer from '@/components/graphics/LazyMapViewer'
import Link from 'next/link'
import { Check, Plus, Search, X } from 'lucide-react'
import AtlasHeader, { FloorOptions } from '../AtlasHeader'
import WatchButton from '@/components/WatchButton'
import { floorGuide, masses, structureQuery } from '@/lib/catalog-discovery'
import CatalogFloor from '@/components/CatalogFloor'
import CopyComparison from '@/components/CopyComparison'
import { galleryComparisonHref, galleryHref, galleryMatches, galleryPath, galleryView, orders } from '@/lib/map-gallery'
import { studyLabel, studyLabels, type StudyKind } from '@/lib/map-studies'
import { collections } from '@/lib/map-guides'
import { atoms, type Molecule } from '@/lib/map-summary'
import MapSources from '../MapSources'
import { pushAtlasView, useAtlasSearch, useScrollMemory } from '../use-atlas-search'
import { rememberProfileOrigin } from '@/lib/profile-origin'
import { useHydrated } from '@/lib/use-hydrated'

// Server HTML and the hydration pass carry the first cards only; the rest render in a
// background pass right after, so a phone is not hydrating 100 cards before it can respond.
// A client-side mount (Back from a monograph) has nothing to hydrate and renders them all.
const firstPaint = 12

const control = 'min-h-11 min-w-0 rounded-md border border-hairline-strong bg-panel px-2 text-sm text-ink'

export default function Gallery({ entries, areas }: {
  entries: (Molecule & { areas: string[]; kinds: StudyKind[]; paper: { pmid: string; subject: string; details?: string; limit: string } | null })[]
  areas: { slug: string; label: string }[]
}) {
  const search = useAtlasSearch()
  const view = galleryView(search, areas)
  const complete = useDeferredValue(true, useHydrated())
  useScrollMemory(complete)
  const shared = structureQuery(view.area, view.floor, view.mass)
  const href = galleryHref(view)
  const collection = collections.find(group => group.key === view.collection)
  const available = galleryMatches(entries, { ...view, study: '' })
  const matches = view.study ? galleryMatches(entries, view) : available
  const shown = complete ? matches : matches.slice(0, firstPaint)
  const [expanded, setExpanded] = useState<boolean | null>(null)
  const active = [view.area, view.mass, view.collection, view.sort, view.floor].filter(Boolean).length
  const showMore = expanded ?? Boolean(active)
  const [detail, setDetail] = useState<Molecule | null>(null)
  const selected = view.ids.map(id => entries.find(m => m.slug === id)!)

  function change(patch: Partial<typeof view>, replace = false) {
    const next = galleryHref({ ...view, ...patch })
    if (next !== href) pushAtlasView(next, replace)
  }

  function toggle(slug: string) {
    change({ ids: view.ids.includes(slug) ? view.ids.filter(id => id !== slug) : [...view.ids, slug] })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-3 sm:px-8 sm:py-9">
      <AtlasHeader title="Molecular gallery" count={entries.length}>
        <p className="text-sm text-ink-muted sm:text-base">Select two maps to compare their structures and studies.</p>
      </AtlasHeader>
      <div className="mb-4 grid grid-cols-3 gap-1.5 sm:grid-cols-[1fr_auto_auto_auto]">
        <label className={control + ' col-span-full flex items-center gap-2 sm:col-span-1'}>
          <Search size={17} />
          <input type="search" maxLength={100} className="min-h-11 min-w-0 flex-1 text-base" aria-label="Search structures" placeholder="Name, formula or PubChem CID" value={view.q} onChange={e => change({ q: e.target.value }, true)} />
        </label>
        <button type="button" className="reference-link px-1 text-sm" aria-expanded={showMore} onClick={() => setExpanded(!showMore)}>
          {showMore ? 'Hide filters' : 'Filters'}{active ? ' (' + active + ')' : ''}
        </button>
        <button className="reference-link px-1 text-sm" onClick={() => change({ q: '', collection: '', area: '', study: '', floor: '', mass: '', sort: '' })}>Reset filters</button>
        <div key={href} className="rounded-md border border-hairline-strong bg-panel px-1 text-center sm:px-3 text-sm font-semibold text-accent">
          <CopyComparison href={href} subject="gallery" />
        </div>
        <div className={showMore ? 'col-span-full grid gap-2 sm:grid-cols-3 lg:grid-cols-5' : 'hidden'}>
          <select className={control} aria-label="Curated collection" value={view.collection} onChange={e => change({ collection: e.target.value })}>
            <option value="">All collections</option>
            {collections.map(({ key, label, members }) => <option key={key} value={key}>{label} ({members.length})</option>)}
          </select>
          <select className={control} aria-label="Research area" value={view.area} onChange={e => change({ area: e.target.value })}>
            <option value="">All research areas</option>
            {areas.map(area => <option key={area.slug} value={area.slug}>{area.label}</option>)}
          </select>
          <select className={control} aria-label="Evidence floor" value={view.floor} onChange={e => change({ floor: e.target.value })}>
            <FloorOptions />
          </select>
          <select className={control} aria-label="Filter by mass" value={view.mass} onChange={e => change({ mass: e.target.value })}>
            <option value="">All masses</option>
            {masses.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <select className={control} aria-label="Sort structures" value={view.sort} onChange={e => change({ sort: e.target.value })}>
            <option value="">Featured</option>
            {orders.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      </div>
      <fieldset className="mb-3 min-w-0 border-y border-hairline py-3">
        <legend className="sr-only">Featured paper</legend>
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {(['', 'human', 'animal', 'lab', 'review'] as const).map(kind => (
            <button key={kind} aria-pressed={view.study === kind} onClick={() => change({ study: kind })}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-hairline px-3 text-sm font-medium hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-surface">
              {kind ? studyLabels[kind] : 'All maps'}
              <span className="font-mono text-xs">{kind ? available.filter(m => m.kinds.includes(kind)).length : available.length}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-muted">Filter by featured paper. A mixed study can appear in two groups.</p>
      </fieldset>
      <div className="mb-3 flex flex-wrap justify-between gap-1 text-sm">
        <strong role="status">{collection && collection.label + ' · '}{matches.length} of {collection?.members.length ?? entries.length} maps</strong>
        <span className="text-ink-muted">Independent scales · Research use only</span>
        <details className="w-full text-sm leading-relaxed">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium text-accent">How to read maps and evidence</summary>
          <div className="flex flex-wrap gap-3 rounded-md bg-[#fffcf4] px-3 py-2 text-xs text-[#103848]">
            {atoms.map(([symbol, label, color]) => (
              <span key={symbol} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full ring-1 ring-hairline-strong" style={{ backgroundColor: color }} />{label}</span>
            ))}
          </div>
          <p className="mt-2 max-w-prose text-ink-muted">Maps show heavy atoms and omit bond order and stereochemistry. Counts cover saved records only. {floorGuide} The featured paper describes one study. Choose All maps to include compounds without a paper.</p>
        </details>
      </div>
      {!matches.length && <p>No matching structures. Try another search or reset the filters.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((m, index) => {
          const picked = view.ids.includes(m.slug)
          return (
            <article key={m.slug} className={`flex min-w-0 flex-col overflow-hidden rounded-xl border bg-panel shadow-xs [contain-intrinsic-size:auto_46rem] [content-visibility:auto] hover:border-accent ${picked ? 'border-accent ring-1 ring-accent' : 'border-hairline'}`}>
              <div className="flex flex-wrap px-4 py-3 items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold wrap-anywhere"><Link prefetch={false} href={'/catalog/' + m.slug} onNavigate={() => rememberProfileOrigin(m.slug, galleryPath + search)} className="inline-flex min-h-11 items-center hover:underline">{m.name}</Link></h2>
                <strong className="text-sm text-accent tabular-nums">{m.mass} Da</strong>
              </div>
              <MapPreview entry={m} eager={index === 0} onOpen={() => setDetail(m)} />
              <div className="flex flex-1 flex-col p-4">
                <CatalogFloor floor={m.floor} />
                {m.paper && (
                  <div className="mt-3 rounded-md bg-wash p-3 text-sm">
                    <a className="block hover:underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + m.paper.pmid + '/'}>
                      <span className="block font-semibold text-accent">{studyLabel(m.kinds)} · PMID {m.paper.pmid} ↗</span>
                      <span className="mt-1 block">{m.paper.subject}</span>
                    </a>
                    {m.paper.details && <p className="mt-1 text-ink-muted">{m.paper.details}</p>}
                    <details className="mt-1">
                      <summary className="flex min-h-11 cursor-pointer items-center font-medium text-accent">Study limit</summary>
                      <p>{m.paper.limit}</p>
                    </details>
                  </div>
                )}
                <p className="mt-2 mb-3 font-scientific text-sm break-all text-ink-muted">{m.formula}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                  <span className="text-xs leading-relaxed text-ink-muted">{m.evidence.studies} {m.evidence.studies === 1 ? 'study' : 'studies'} · {m.evidence.citations} citations</span>
                  <WatchButton slug={m.slug} compactName={m.name} />
                  <button aria-pressed={picked} aria-label={'Compare ' + m.name} className="reference-link shrink-0 aria-pressed:bg-ink aria-pressed:text-surface disabled:opacity-50" disabled={!picked && selected.length === 2} onClick={() => toggle(m.slug)}>
                    {picked ? <Check size={15} /> : <Plus size={15} />}Compare
                  </button>
                </div>
                <MapSources entry={m} />
              </div>
            </article>
          )
        })}
      </div>
      {matches.length > firstPaint && (
        <noscript>
          <p className="mt-4 text-sm text-ink-muted">Showing {firstPaint} of {matches.length} maps without JavaScript. <Link className="font-medium text-accent underline" href="/catalog">Browse every compound in the catalog</Link>.</p>
        </noscript>
      )}
      <nav aria-label="Atlas collections" className="my-5 flex flex-wrap justify-between gap-3">
        <Link className="reference-link" href="/research-atlas/collections">All collections →</Link>
        <div className="flex flex-wrap gap-x-4 font-medium text-accent">
          <Link className="inline-flex min-h-11 items-center hover:underline" href={'/catalog' + shared}>{shared ? 'Catalog by area, tier and mass' : 'Browse catalog'} →</Link>
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/workspace">Saved workspace →</Link>
        </div>
      </nav>
      {selected.length > 0 && (
        <aside aria-label="Gallery comparison" className="sticky bottom-[var(--research-banner-height,0px)] z-30 mx-auto mt-5 flex max-h-[45dvh] max-w-3xl items-center gap-1 overflow-auto rounded-lg border border-hairline-strong bg-panel p-1.5 shadow-lg sm:gap-2 sm:p-3">
          <span role="status" className={selected.length === 2 ? 'sr-only sm:not-sr-only' : 'shrink-0 pl-1 text-sm font-semibold'}>{selected.length === 1 ? 'Choose a second map' : '2 maps selected'}</span>
          {selected.map(m => (
            <button key={m.slug} className="reference-link min-w-0 flex-1 gap-1 px-1 sm:px-3" title={m.name} aria-label={'Remove ' + m.name} onClick={() => toggle(m.slug)}><span className="wrap-anywhere">{m.name}</span> <X className="shrink-0" size={14} /></button>
          ))}
          {selected.length === 2 && <Link href={galleryComparisonHref(view)} className="reference-button shrink-0 px-2 sm:px-4"><span>Compare<span className="sr-only sm:not-sr-only"> maps</span> →</span></Link>}
        </aside>
      )}
      {detail && <LazyMapViewer entry={detail} onClose={() => setDetail(null)} />}
    </div>
  )
}
