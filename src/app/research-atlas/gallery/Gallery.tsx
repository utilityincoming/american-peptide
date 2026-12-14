'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Check, Maximize2, Plus, Search, X } from 'lucide-react'
import CopyComparison from '@/components/CopyComparison'
import { galleryHref, galleryMatches, galleryView, masses, orders } from '@/lib/map-gallery'
import { collections } from '@/lib/map-guides'
import { mapHref } from '@/lib/map-comparison'
import { atoms, type Molecule } from '@/lib/map-summary'
import MapSources from '../MapSources'
import { MapViewer } from '../MapViewer'
import { pushAtlasView, useAtlasSearch } from '../use-atlas-search'

const control = 'min-h-11 min-w-0 rounded-md border border-hairline-strong bg-panel px-2 text-sm text-ink'

export default function Gallery({ entries }: { entries: Molecule[] }) {
  const view = galleryView(useAtlasSearch())
  const href = galleryHref(view)
  const collection = collections.find(group => group.key === view.collection)
  const matches = galleryMatches(entries, view)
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
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-9">
      <Link href="/research-atlas" className="reference-label inline-flex min-h-10 items-center gap-2 hover:underline">
        <ArrowLeft size={15} /> Research atlas
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="reference-heading">Molecular gallery</h1>
          <p className="mt-3 text-ink-muted">Open a map to zoom in, or select two compounds to compare.</p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-ink-muted">
          {atoms.map(([symbol, label, color]) => (
            <span key={symbol} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full ring-1 ring-hairline-strong" style={{ backgroundColor: color }} />{label}</span>
          ))}
        </div>
      </div>
      <nav aria-label="Atlas collections" className="mt-4 flex flex-wrap gap-2">
        <Link className="reference-link" href="/research-atlas/collections">All collections →</Link>
        <Link className="reference-link" href="/research-atlas/collections/incretins">Incretin analogues →</Link>
        <Link className="reference-link" href="/research-atlas/collections/amylin">Amylin and analogues →</Link>
      </nav>
      <div className="my-5 grid grid-cols-2 gap-2 border-y border-hairline py-4 sm:grid-cols-4 lg:grid-cols-[1fr_minmax(0,14rem)_auto_auto_auto_auto]">
        <label className={control + ' col-span-2 flex items-center gap-2 lg:col-span-1'}>
          <Search size={17} />
          <input type="search" maxLength={100} className="min-h-11 min-w-0 flex-1 text-base" aria-label="Search structures" placeholder="Name, formula or PubChem CID" value={view.q} onChange={e => change({ q: e.target.value }, true)} />
        </label>
        <select className={control + ' col-span-2 lg:col-span-1'} aria-label="Curated collection" value={view.collection} onChange={e => change({ collection: e.target.value })}>
          <option value="">All collections</option>
          {collections.map(({ key, label, members }) => <option key={key} value={key}>{label} ({members.length})</option>)}
        </select>
        <select className={control} aria-label="Filter by mass" value={view.mass} onChange={e => change({ mass: e.target.value })}>
          <option value="">All masses</option>
          {masses.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select className={control} aria-label="Sort structures" value={view.sort} onChange={e => change({ sort: e.target.value })}>
          <option value="">Featured</option>
          {orders.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <button className="reference-link" onClick={() => change({ q: '', collection: '', mass: '', sort: '' })}>Reset filters</button>
        <div key={href} className="rounded-md border border-hairline-strong bg-panel px-3 text-center text-sm font-semibold text-accent">
          <CopyComparison href={href} subject="gallery" />
        </div>
      </div>
      <div className="mb-4 flex flex-wrap justify-between gap-2 text-sm">
        <strong role="status">{collection && collection.label + ' · '}{matches.length} of {collection?.members.length ?? entries.length} maps</strong>
        <span className="text-ink-muted">Independent scales · Research use only</span>
        <p className="w-full text-xs leading-relaxed text-ink-muted">Heavy atoms only. Bond order and stereochemistry omitted. Counts reflect saved records only.</p>
      </div>
      {!matches.length && <p>No matching structures. Try another search or reset the filters.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map((m, index) => {
          const picked = view.ids.includes(m.slug)
          return (
            <article key={m.slug} className="min-w-0 overflow-hidden rounded-xl border border-hairline bg-panel hover:border-accent">
              <div className="relative border-b border-hairline bg-[#fffcf4] text-[#31546a]">
                <span className="pointer-events-none absolute top-3 left-4 font-mono text-xs">CID {m.cid}</span>
                <button aria-label={'Enlarge ' + m.name + ' map'} className="flex w-full justify-center pt-9 pb-5 focus-visible:-outline-offset-4" onClick={() => setDetail(m)}>
                  <Maximize2 className="absolute top-3 right-4" size={16} />
                  <span className="relative block aspect-[420/280] w-full max-w-[300px] overflow-hidden">
                    <Image unoptimized loading={index < 3 ? 'eager' : 'lazy'} src={m.path + '-map.svg'} width={420} height={540} alt="" className="absolute -top-[35.714%] w-full" />
                  </span>
                </button>
                {m.slug === 'ghk-cu' && <span className="pointer-events-none absolute bottom-1 left-4 text-xs">Anion map · Neutral mass</span>}
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-2xl font-semibold wrap-anywhere"><Link href={'/catalog/' + m.slug} className="hover:underline">{m.name}</Link></h2>
                  <strong className="text-sm text-accent tabular-nums">{m.mass} Da</strong>
                </div>
                <p className="mt-2 font-scientific text-sm break-all text-ink-muted">{m.formula}</p>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-hairline pt-3">
                  <span className="text-xs leading-relaxed text-ink-muted">{m.evidence.studies} {m.evidence.studies === 1 ? 'study' : 'studies'} · {m.evidence.citations} citations</span>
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
      {selected.length > 0 && (
        <aside aria-label="Gallery comparison" className="sticky bottom-[var(--research-banner-height,0px)] z-30 mx-auto mt-5 flex max-h-[45dvh] max-w-3xl flex-wrap items-center gap-2 overflow-auto rounded-lg border border-hairline-strong bg-panel p-3 shadow-lg">
          <span className="text-sm font-semibold">{selected.length} / 2</span>
          {selected.map(m => (
            <button key={m.slug} className="reference-link" aria-label={'Remove ' + m.name} onClick={() => toggle(m.slug)}>{m.name} <X size={14} /></button>
          ))}
          {selected.length === 2 && <Link href={mapHref(view.ids)} className="reference-button ml-auto">Compare maps →</Link>}
        </aside>
      )}
      {detail && <MapViewer entry={detail} onClose={() => setDetail(null)} />}
    </div>
  )
}
