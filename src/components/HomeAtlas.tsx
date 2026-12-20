'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, ArrowLeftRight, Check, Plus, X } from 'lucide-react'
import { useComparisonSelection } from '@/lib/use-comparison-selection'
import { comparisonHref } from '@/lib/comparison-ids'
import { mapHref } from '@/lib/map-comparison'
import { atlasPath } from '@/lib/atlas-figures'
import type { MapIdentity } from '@/lib/map-summary'
import type { HomeEntry } from '@/lib/home-atlas'
import Link from './HoverPrefetchLink'
import LazyMapViewer from './graphics/LazyMapViewer'

type Props = { entries: HomeEntry[] }

function thumbnail(slug: HomeEntry['slug']) {
  return `${atlasPath(slug)}/${slug}-thumb.svg`
}

const control = 'atlas-control inline-flex size-11 items-center justify-center rounded-full border hover:bg-white/10'

type GalleryEntry = MapIdentity & {
  drawing: React.ReactNode
  elements: { symbol: string; label: string; count: number; color: string }[]
}

export function AtlasGallery({ entries }: { entries: GalleryEntry[] }) {
  const [index, setIndex] = useState(0)
  const [large, setLarge] = useState(false)
  const entry = entries[index]
  const [highlight, setHighlight] = useState('')
  const active = entry.elements.find(element => element.symbol === highlight)
  function select(i: number) {
    setHighlight('')
    setIndex(i)
  }
  return (
    <figure aria-label="Molecular structures" className="atlas-plate">
      <div className="flex items-center justify-between gap-2">
        <span className="text-micro">Molecular atlas · {index + 1} / {entries.length}</span>
        <button aria-haspopup="dialog" onClick={() => setLarge(true)}
          className="atlas-enlarge min-h-11 rounded-lg border px-3 text-sm font-semibold hover:underline">
          Enlarge +
        </button>
      </div>
      <div data-highlight={active?.symbol} className="home-map">
        {entry.drawing ?? (
          <Image unoptimized loading="eager" src={entry.path + '-thumb.svg'} width={340} height={340}
            alt={entry.name + ' molecular map'} className="h-full w-full object-contain" />
        )}
      </div>
      {entry.drawing && (
        <div className="pb-3 text-center">
          <div role="group" aria-label="Highlight atoms" className="flex flex-wrap justify-center gap-x-3">
            {entry.elements.map(({ symbol, label, color }) => (
              <button key={symbol} aria-pressed={highlight === symbol} onClick={() => setHighlight(highlight === symbol ? '' : symbol)}
                className="flex min-h-10 items-center gap-1.5 text-sm hover:underline aria-pressed:underline">
                <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: color }} />{label}
              </button>
            ))}
          </div>
          <p role="status" className="text-xs">
            {active ? active.count + ' ' + active.label.toLowerCase() + (active.count === 1 ? ' atom' : ' atoms') + ' highlighted'
              : entry.slug === 'ghk-cu' ? 'Dashed lines show copper–nitrogen contacts.' : 'Bond order and stereochemistry omitted.'}
          </p>
        </div>
      )}
      {large && <LazyMapViewer entry={entry} onClose={() => setLarge(false)} />}
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-y py-3">
        <div aria-live="polite" className="min-w-0 flex-1">
          <Link href={'/catalog/' + entry.slug} className="font-serif text-2xl wrap-anywhere hover:underline lg:text-3xl">{entry.name}</Link>
          <p className="text-sm">{entry.slug === 'ghk-cu' ? 'Anion map · Neutral mass' : 'Heavy atoms'} · {entry.mass} Da</p>
          <a href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + entry.cid} className="text-xs hover:underline">PubChem CID {entry.cid}</a>
        </div>
        <div className="flex gap-1">
          <button aria-label="Previous structure" className={control} onClick={() => select((index + entries.length - 1) % entries.length)}>
            <ArrowLeft className="size-5" />
          </button>
          <button aria-label="Next structure" className={control} onClick={() => select((index + 1) % entries.length)}>
            <ArrowRight className="size-5" />
          </button>
        </div>
      </figcaption>
      <div className="flex flex-wrap justify-between gap-x-2">
        {entries.map((item, i) => item.drawing && (
          <button key={item.slug} aria-pressed={index === i} onClick={() => select(i)}
            className="atlas-choice min-h-11 border-t-2 border-transparent text-xs font-semibold hover:underline sm:text-sm">
            {item.name}
          </button>
        ))}
      </div>
    </figure>
  )
}

const filters = ['All', 'Human', 'Animal', 'Laboratory', 'Review', 'Commentary', 'Related only'] as const
type Filter = typeof filters[number]

function matches(setting: HomeEntry['setting'], filter: Filter) {
  return filter === 'All' || setting === filter ||
    (setting === 'Animal + lab' && (filter === 'Animal' || filter === 'Laboratory'))
}

export function AtlasIndex({ entries }: Props) {
  const [filter, setFilter] = useState<Filter>('All')
  const { selected, setSelected } = useComparisonSelection(new Set(entries.map(entry => entry.slug)), 'atlas')
  const pair = selected.map(slug => entries.find(entry => entry.slug === slug)!)
  const full = pair.length === 2
  function remove(slug: string) {
    setSelected(selected.filter(id => id !== slug))
  }
  const visible = entries.filter(entry => matches(entry.setting, filter))
  const previewSize = 6
  function records(rows: HomeEntry[]) {
    return (
      <ul className="divide-y divide-hairline border-y border-hairline">
        {rows.map(({ slug, name, setting, paper, context, status, mechanism, verified }) => (
          <li key={slug} className="relative grid scroll-mb-44 items-start gap-x-5 gap-y-2 py-4 hover:bg-wash md:grid-cols-[1.2fr_1fr_1fr] lg:px-4 lg:grid-cols-[1.35fr_1fr_1fr_0.8fr]">
            <Link href={`/catalog/${slug}`} aria-label={name} className="flex items-center gap-3 pr-12 font-serif text-xl font-medium hover:underline md:pr-0">
              <Image unoptimized src={thumbnail(slug)} alt={`Molecular map of ${name}`} width={56} height={56} className="shrink-0 rounded-sm border border-hairline" />
              {name}
            </Link>
            <button type="button" aria-label={`Compare ${name}`} aria-pressed={selected.includes(slug)}
              disabled={full && !selected.includes(slug)}
              onClick={() => selected.includes(slug) ? remove(slug) : setSelected([...selected, slug])}
              className="absolute top-4 right-0 lg:right-3 inline-flex size-11 items-center justify-center rounded-full border border-hairline-strong text-accent hover:bg-wash disabled:opacity-40 aria-pressed:bg-ink aria-pressed:text-surface">
              {selected.includes(slug) ? <Check className="size-5" /> : <Plus className="size-5" />}
            </button>
            <div className="flex flex-wrap items-center gap-x-3 text-sm md:block md:pr-10 lg:pr-0">
              <p className="font-semibold text-accent">{setting} · {paper.year}</p>
              <a className="inline-block py-1 text-ink-muted underline underline-offset-4" href={`https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`}>PMID {paper.pmid}</a>
            </div>
            <Link href={`/catalog/${slug}#mechanism`} className="text-sm hover:underline md:pr-12 lg:pr-0">
              <span className="font-medium">{mechanism}</span>
              <span className="block text-ink-muted">{status} mechanism</span>
            </Link>
            <p className="text-xs text-ink-muted md:col-start-1 md:text-sm lg:pr-12 lg:col-start-auto"><span className="lg:sr-only">Record verified </span><time className="whitespace-nowrap lg:block" dateTime={verified}>{verified}</time></p>
            <div className="text-sm md:col-span-2 md:col-start-2 lg:col-span-3 lg:col-start-2">
              {setting === 'Related only' && <p className="font-medium text-action">{context}</p>}
              <details>
                <summary className="cursor-pointer py-1 font-medium text-accent hover:underline">
                  Study context<span className="sr-only"> for {name}</span>
                </summary>
                <div className="mt-2 max-w-2xl space-y-2 border-l-2 border-accent pl-4">
                  {setting !== 'Related only' && <p>{context}</p>}
                  <a className="block text-accent underline underline-offset-4" href={`https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`}>{paper.title}</a>
                  <p className="text-ink-muted">{paper.journal} · Retrieved <time className="whitespace-nowrap" dateTime={paper.retrieved}>{paper.retrieved}</time></p>
                </div>
              </details>
            </div>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <section id="atlas" aria-labelledby="atlas-title" className="scroll-mt-24">
      <p className="text-micro text-action">Selected papers · {entries.length} compounds</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h2 id="atlas-title" className="font-serif text-3xl font-medium tracking-tight sm:text-4xl">Explore the evidence</h2>
        <Link className="reference-link" href="/research-atlas#connections">Explore connections in the atlas →</Link>
      </div>
      <p className="mt-3 max-w-3xl text-ink-muted">
        Filter by study setting or publication type. Select two compounds to compare them side by side.
      </p>
      <details className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
        <summary className="cursor-pointer py-2 font-medium text-accent">How to read the atlas</summary>
        <p>Maps show heavy atoms at independent scales. Established describes a known molecular interaction.
          Proposed marks a hypothesis. Unresolved means the pathway remains unclear. None establishes clinical benefit.</p>
        <p className="mt-2">Each label describes one paper. Animal + lab appears in both filters.
          Related only flags evidence for a different form. Reviews and commentary discuss earlier work.</p>
      </details>
      <div role="group" aria-label="Filter featured papers" className="my-5 flex flex-wrap items-center gap-1.5 sm:gap-2">
        {filters.map(label => (
          <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}
            className="min-h-11 rounded-sm border border-hairline-strong px-3 sm:px-4 text-sm font-medium hover:underline aria-pressed:bg-ink aria-pressed:text-surface">
            {label}
          </button>
        ))}
        <span className="ml-auto text-sm tabular-nums text-ink-muted" role="status">{visible.length} of {entries.length} compounds</span>
      </div>
      <div aria-hidden="true" className="hidden grid-cols-[1.35fr_1fr_1fr_0.8fr] gap-x-5 border-t-2 border-accent bg-wash px-4 py-3 text-micro text-ink-muted lg:grid">
        <span>Compound</span><span>Selected paper</span><span>Mechanism</span><span>Record verified</span>
      </div>
      {filter === 'All' && visible.length > previewSize ? (
        <>
          {records(visible.slice(0, previewSize))}
          <details className="mt-2">
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-accent hover:underline">
              <span className="atlas-more">Show all {visible.length} compounds ↓</span>
              <span className="atlas-less">Show fewer compounds ↑</span>
            </summary>
            {records(visible.slice(previewSize))}
          </details>
        </>
      ) : records(visible)}
      <p role="status" className="sr-only">{pair.map(entry => entry.name).join(' and ')} · {pair.length} of 2 selected</p>
      {pair.length > 0 && (
        <aside aria-label="Atlas comparison" className="sticky bottom-[var(--research-banner-height,0px)] z-30 flex max-h-[45dvh] flex-wrap items-center gap-x-4 overflow-auto border-t-2 border-accent bg-panel px-3 py-2 shadow-lg sm:px-5">
          <div className="grid w-full grid-cols-2 items-center gap-2 sm:w-auto sm:flex-1">
            {pair.map(entry => (
              <button key={entry.slug} onClick={() => remove(entry.slug)} aria-label={`Remove ${entry.name}`}
                className="flex min-h-11 items-center justify-between gap-1 rounded-sm bg-wash px-2 text-left text-sm font-semibold">
                {entry.name}<X className="size-4 shrink-0" />
              </button>
            ))}
            {!full && <span className="text-sm text-ink-muted">Choose one more</span>}
          </div>
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:gap-4">
            <button className="min-h-11 text-sm hover:underline" onClick={() => setSelected([])}>Clear</button>
            {full && (
              <>
                <button className="inline-flex min-h-11 items-center gap-2 text-sm hover:underline" onClick={() => setSelected([...selected].reverse())}>
                  <ArrowLeftRight className="size-4" /> Swap
                </button>
                <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline" href={mapHref(selected)}>View maps</Link>
                <Link className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-ink px-4 text-sm font-semibold text-surface" href={comparisonHref(selected)}>
                  Compare <ArrowRight className="size-4" />
                </Link>
              </>
            )}
          </div>
        </aside>
      )}
    </section>
  )
}
