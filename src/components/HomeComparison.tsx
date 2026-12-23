'use client'

import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import { ArrowLeftRight, ArrowRight, ExternalLink } from 'lucide-react'
import { discoveryEvent } from '@/lib/discovery-events'
import { comparisonHref, pairKey } from '@/lib/comparison-ids'
import { mapHref } from '@/lib/map-comparison'
import type { MapIdentity } from '@/lib/map-summary'
import Link from './HoverPrefetchLink'

type Choice = Omit<MapIdentity, 'formula'> & { drawing?: ReactNode }

export default function HomeComparison({ choices, guides }: { choices: Choice[]; guides: Record<string, string> }) {
  const [ids, setIds] = useState(['glutathione', 'ghk-cu'])
  const pair = ids.map(id => choices.find(c => c.slug === id)!)

  const guide = guides[pairKey(ids[0], ids[1])]

  function update(next: string[]) {
    setIds(next)
    discoveryEvent('comparison_changed')
  }

  function pick(index: number) {
    return (
      <label className="min-w-0 flex-1 rounded-xl border border-hairline-strong bg-panel px-3 py-2 focus-within:ring-2 focus-within:ring-accent">
        <span className="text-micro text-accent">Peptide {index + 1}</span>
        <select className="block min-h-9 w-full cursor-pointer truncate bg-panel font-semibold text-ink"
          value={ids[index]} onChange={event => update(ids.map((id, i) => i === index ? event.target.value : id))}>
          {choices.map(({ slug, name }) => (
            <option key={slug} disabled={slug === ids[1 - index]} value={slug}>{name}</option>
          ))}
        </select>
      </label>
    )
  }

  return (
    <section id="compare-peptides" aria-labelledby="compare-heading" className="grid scroll-mt-24 items-center gap-7 md:grid-cols-[1fr_1.12fr] lg:gap-14">
      <div className="min-w-0">
        <p className="flex items-center gap-3 text-micro text-accent"><span className="h-0.5 w-8 bg-[#ec8668]" />Molecular comparison</p>
        <h2 id="compare-heading" className="mt-4 font-serif text-[clamp(2rem,4.1vw,3.75rem)] leading-[1.05] tracking-[-.045em]">
          Compare peptides <span className="block text-accent">side by side</span>
        </h2>
        <p className="mt-4 max-w-md leading-relaxed text-pretty text-ink-muted sm:text-lg">
          Choose two profiles to compare molecular structures, mass and published evidence.
        </p>
        <div className="mt-6 flex items-center">
          {pick(0)}
          <button type="button" aria-label="Swap peptides" className="inline-flex size-11 shrink-0 items-center justify-center text-ink-muted hover:text-accent"
            onClick={() => update([ids[1], ids[0]])}>
            <ArrowLeftRight size={18} />
          </button>
          {pick(1)}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
          <Link href={comparisonHref(ids)} onClick={() => discoveryEvent('comparison_started')} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#10545a] px-4 text-white hover:underline">
            Compare profiles <ArrowRight size={16} aria-hidden />
          </Link>
          {guide && <Link href={guide} className="inline-flex min-h-11 items-center text-accent hover:underline">Read the evidence guide →</Link>}
          <Link href="/catalog/compare" className="inline-flex min-h-11 items-center text-accent hover:underline">All profiles</Link>
        </div>
      </div>
      <div className="atlas-plate home-pair">
        <div className="flex items-center justify-between gap-2">
          <span className="text-micro">Molecular atlas</span>
          <Link href={mapHref(ids)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline">
            Open maps <ExternalLink size={15} aria-hidden />
          </Link>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3" aria-live="polite" aria-atomic="true">
          {pair.map(entry => (
            <div key={entry.slug} className="min-w-0">
              <div className="home-map">
                {entry.drawing ?? <Image unoptimized src={entry.path + '-thumb.svg'} width={260} height={260}
                  alt={entry.name + ' molecular map'} className="size-full rounded-lg bg-[#fffcf4] object-contain" />}
              </div>
              <Link className="mt-3 block font-serif text-xl leading-tight tracking-tight wrap-anywhere hover:underline lg:text-2xl" href={'/catalog/' + entry.slug}>{entry.name}</Link>
              <p className="mt-1 text-sm tabular-nums">{entry.slug === 'ghk-cu' ? 'Neutral mass · ' : ''}{entry.mass}&nbsp;Da</p>
              <a href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + entry.cid} className="mt-1 inline-block text-xs hover:underline">PubChem CID {entry.cid}</a>
            </div>
          ))}
        </div>
        <p className="mt-4 border-t border-hairline pt-3 text-center text-xs">
          Heavy atoms shown at independent scales.{ids.includes('ghk-cu') && ' GHK-Cu shows the anion.'}
        </p>
      </div>
    </section>
  )
}
