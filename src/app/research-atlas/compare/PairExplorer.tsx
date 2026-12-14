'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ArrowLeftRight, ArrowUpRight, Download, Search, ZoomIn, X } from 'lucide-react'
import { stages } from '@/lib/catalog-evidence'
import CopyComparison from '@/components/CopyComparison'
import { mapHref, mapPair } from '@/lib/map-comparison'
import { pushAtlasView, useAtlasSearch } from '../use-atlas-search'
import { comparisonHref } from '@/lib/comparison-ids'
import { mapSummary, phase, type Molecule } from '@/lib/map-summary'
import { relatedMaps } from '@/lib/map-guides'
import ComparisonSheet from './ComparisonSheet'

const atoms = [['C', 'Carbon', '#0c2942'], ['N', 'Nitrogen', '#00769a'], ['O', 'Oxygen', '#c4344a'], ['S', 'Sulfur', '#997400'], ['Cu', 'Copper', '#b36319']]
const lanes = ['A', 'B']
const select = 'min-h-11 min-w-0 rounded-md border border-hairline-strong bg-panel px-2 text-sm text-ink'

export default function PairExplorer({ entries }: { entries: Molecule[] }) {
  const search = useAtlasSearch()
  const ids = mapPair(new URLSearchParams(search).get('ids'))
  const href = mapHref(ids)
  const viewer = useRef<HTMLDialogElement>(null)
  const [enlarged, setEnlarged] = useState(0)
  const [lane, setLane] = useState(1)
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const pair = ids.map(id => entries.find(entry => entry.slug === id)!)
  const matches = entries.filter(m => (!filter || m.evidence.stage === filter)
    && (m.name + ' ' + m.slug).toLowerCase().includes(query.trim().toLowerCase()))
  const summary = mapSummary(pair)
  const { elements } = summary
  const suggestions = pair.flatMap((m, i) => relatedMaps(m.slug)
    .filter(({ id }) => !ids.includes(id))
    .slice(0, 2)
    .map(({ label, id }) => ({ label, first: m, second: entries.find(entry => entry.slug === id)!, lane: 1 - i })))

  function choose(i: number, slug: string) {
    if (ids.includes(slug)) return
    pushAtlasView(mapHref(ids.map((id, index) => index === i ? slug : id)))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-9">
      <Link href="/research-atlas" className="reference-label inline-flex min-h-10 items-center gap-2 hover:underline">
        <ArrowLeft size={15} /> Research atlas / {entries.length} compounds
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="reference-heading">Compare molecular maps</h1>
        <div className="flex max-w-full flex-wrap items-center gap-3">
          <ComparisonSheet key={href + '-sheet'} pair={pair} href={href} />
          <div key={href} className="max-w-full rounded-md border border-hairline-strong bg-panel px-3 text-sm font-medium text-accent">
            <CopyComparison href={href} subject="map comparison" />
          </div>
          <Link className="reference-button" href={comparisonHref(ids)}>Compare evidence <ArrowUpRight size={17} /></Link>
        </div>
      </div>
      <section id="maps" tabIndex={-1} aria-label="Molecular maps" className="scroll-mt-24 border border-hairline-strong">
        <div className="relative grid grid-cols-2 divide-x divide-[#45617b] bg-[#102e4b] text-[#fffcf4]">
          {pair.map((m, i) => (
            <div key={i} className="flex min-w-0 flex-col">
              <label className={'flex min-h-20 flex-wrap items-center gap-2 px-3 py-3 sm:px-6 ' + (i ? 'pl-6 sm:pl-10' : 'pr-6 sm:pr-10')}>
                <span className="font-scientific text-xs tracking-wider text-[#95eacb]">MAP {lanes[i]}</span>
                <select aria-label={'Compound ' + lanes[i]} className="min-h-11 w-full min-w-0 flex-auto bg-[#102e4b] font-serif text-base font-semibold sm:w-40 sm:text-2xl" value={m.slug} onChange={e => choose(i, e.target.value)}>
                  {entries.map(item => <option key={item.slug} value={item.slug} disabled={item.slug === ids[1-i]}>{item.name}</option>)}
                </select>
              </label>
              <button aria-label={'Enlarge ' + m.name + ' map'} className="relative aspect-[420/280] overflow-hidden bg-[#fffcf4] text-[#102e4b] hover:text-[#00617c] focus-visible:z-10"
                onClick={() => { setEnlarged(i); viewer.current?.showModal() }}>

                <Image src={m.path + '-map.svg'} width={420} height={540} unoptimized alt={m.name + ' heavy atom map'} className="absolute -top-[35.714%] w-full" />
                <ZoomIn className="absolute right-2 bottom-2 size-4 sm:right-4 sm:bottom-4 sm:size-5" aria-hidden />
              </button>
              <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-[#cad8d9] bg-[#fffcf4] px-3 pb-2 text-[#102e4b] sm:px-6">
                <a className="inline-flex min-h-11 items-center gap-1 text-xs underline-offset-4 hover:underline sm:text-sm" href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + m.cid}>CID {m.cid} <ArrowUpRight size={14} /></a>
                <a className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#00617c] hover:underline" href={m.path + '-map.svg'} download aria-label={'Save SVG for ' + m.name}><Download size={15} /> Save SVG</a>
              </div>
            </div>
          ))}
          <button className="absolute top-5 left-1/2 flex size-11 -translate-x-1/2 items-center justify-center rounded-full border border-[#50768b] bg-[#102e4b] text-[#9af3ca] hover:bg-[#1c4867]" aria-label="Swap compounds" onClick={() => pushAtlasView(mapHref([ids[1], ids[0]]))}><ArrowLeftRight size={19} /></button>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#cad8d9] bg-[#f4f2e9] px-4 py-3 text-xs text-[#102e4b] sm:px-6">
          {atoms.filter(([symbol]) => elements.has(symbol)).map(([symbol, label, color]) =>
            <span key={symbol} className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />{label}</span>)}
          <span className="sm:ml-auto">Independent scales · Hydrogen, bond order and stereochemistry omitted</span>
          {elements.has('Cu') && <span>GHK-Cu shows the anion with dashed copper contacts. The mass refers to the neutral form.</span>}
        </div>
        <div className="grid grid-cols-2 divide-x divide-hairline-strong border-t border-hairline-strong bg-panel">
          {pair.map(m => (
            <article key={m.slug} className="min-w-0 p-3 sm:p-6">
              <h2 className="font-serif text-lg font-semibold wrap-anywhere sm:text-2xl"><Link href={'/catalog/' + m.slug} className="hover:underline">{m.name} <ArrowUpRight aria-hidden className="inline size-4" /></Link></h2>
              <p className="mt-1 font-scientific text-xs break-all text-ink-muted sm:text-sm">{m.formula}</p>
              <div className="mt-4 text-lg font-semibold tabular-nums sm:text-2xl">{m.mass} Da</div>
              <div aria-hidden className="my-2 h-1.5 bg-fill-strong"><div className="h-full bg-accent" style={{ width: 100 * m.mass / Math.max(...pair.map(item => item.mass)) + '%' }} /></div>
              <p className="mt-4 text-sm font-semibold">{phase(m)}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">{m.evidence.studies} registered · {m.evidence.citations} citations</p>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">Record verified <time dateTime={m.evidence.verified}>{m.evidence.verified}</time></p>
            </article>
          ))}
        </div>
        <div className="reference-panel" aria-live="polite">
          <p className="mb-1 text-xs font-semibold text-accent">Research use only</p>
          <strong>{summary.mass}</strong>
          <p className="mt-2 tabular-nums">{summary.formula}</p>
          <p className="mt-1 tabular-nums">{summary.coverage}</p>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">Mass bars share a linear scale. Counts cover saved records only. The highest phase in saved registry records does not establish efficacy or approval.</p>
        </div>
      </section>

      {suggestions.length > 0 && (
        <section aria-label="Related comparisons" className="mt-6">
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

      <dialog ref={viewer} aria-label="Molecular map detail" className="fixed inset-0 m-auto w-[min(96vw,1000px)] rounded-lg bg-[#fffcf4] text-[#102e4b] backdrop:bg-black/70">
        <div className="flex items-center justify-between gap-3 border-b border-[#cad8d9] px-4 py-2">
          <h2 className="font-serif text-xl font-semibold">{pair[enlarged].name}</h2>
          <button aria-label="Close map" className="flex size-11 shrink-0 items-center justify-center" onClick={() => viewer.current?.close()}><X /></button>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Enlarged structure">
          <div className="relative aspect-[420/280] min-w-[650px] overflow-hidden">
            <Image src={pair[enlarged].path + '-map.svg'} width={420} height={540} unoptimized alt={pair[enlarged].name + ' enlarged map'} className="absolute -top-[35.714%] w-full" />
          </div>
        </div>
        <p className="border-t border-[#cad8d9] p-4 text-sm"><span className="sm:hidden">Scroll horizontally to explore. </span>Heavy atoms only · Bond order and stereochemistry omitted · Research use only</p>
      </dialog>

      <section aria-label="Structure library" className="mt-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-3xl font-semibold">Structure library</h2>
          <div className="flex items-center gap-2 text-sm">Replace {lanes.map((label, i) => <button key={label} aria-pressed={lane === i} onClick={() => setLane(i)} className="reference-link aria-pressed:bg-ink aria-pressed:text-surface">Map {label}</button>)}</div>
        </div>
        <div className="my-4 flex flex-wrap items-center gap-3">
          <label className={select + ' flex min-w-0 flex-auto items-center gap-2'}><Search size={18} /><input aria-label="Search structures" type="search" placeholder="Find a compound" className="min-h-11 min-w-0 flex-1" value={query} onChange={e => setQuery(e.target.value)} /></label>
          <select aria-label="Highest registered phase" className={select} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All study phases</option>
            {stages.map(([key, label]) => <option key={key} value={key}>{label} ({entries.filter(m => m.evidence.stage === key).length})</option>)}
          </select>
          <span role="status" className="text-sm text-ink-muted">{matches.length} of {entries.length}</span>
        </div>
        {!matches.length && <button className="reference-link" onClick={() => { setFilter(''); setQuery('') }}>Clear filters</button>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {matches.map(m => (
            <button key={m.slug} disabled={ids.includes(m.slug)} onClick={() => {
              choose(lane, m.slug)
              const maps = document.getElementById('maps')
              maps?.focus({ preventScroll: true })
              maps?.scrollIntoView()
            }} className="flex flex-col items-start gap-1 border-t-2 border-accent bg-wash p-3 text-left hover:bg-fill-strong disabled:border-ink">
              <Image width={100} height={100} alt="" className="mb-2 w-full bg-[#fffcf4] object-contain" style={{ height: 100 }} src={m.path + '-thumb.svg'} unoptimized />
              <span className="font-serif text-base font-semibold wrap-anywhere">{m.name}</span>
              <span className="text-xs text-ink-muted">{phase(m)}</span>
              <span className="mt-auto pt-2 text-xs font-medium text-accent">{ids.includes(m.slug) ? 'Selected · ' + lanes[ids.indexOf(m.slug)] : 'Use for ' + lanes[lane] + ' ↑'}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
