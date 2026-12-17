'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import CopyComparison from '@/components/CopyComparison'
import LazyMapViewer from '@/components/graphics/LazyMapViewer'
import { mapHref } from '@/lib/map-comparison'
import type { Molecule } from '@/lib/map-summary'
import MapPreview from '../MapPreview'
import { returnHref } from '@/lib/return-trail'
import { pushAtlasView, useAtlasSearch, useScrollMemory } from '../use-atlas-search'
import type { topics as researchTopics } from './topics'

const views = ['Findings', 'Mechanisms', 'Structures']

export default function Questions({ topics }: { topics: typeof researchTopics }) {
  const search = useAtlasSearch()
  const params = new URLSearchParams(search)
  const topic = topics.find(t => t.key === params.get('topic')) ?? topics[0]
  const view = views.find(label => label.toLowerCase() === params.get('view')) ?? views[0]
  const [detail, setDetail] = useState<Molecule | null>(null)
  useScrollMemory()

  function href(key: string, label: string) {
    return '/research-atlas/questions?topic=' + key + '&view=' + label.toLowerCase()
  }

  return (
    <>
      <div role="group" aria-label="Topic" className="mb-5 grid gap-2 sm:grid-cols-3 sm:gap-3">
        {topics.map(({ key, label }, i) => (
          <button key={key} aria-pressed={key === topic.key}
            onClick={() => key !== topic.key && pushAtlasView(href(key, view))}
            className="group flex min-h-12 items-center gap-3 rounded-lg border border-hairline-strong bg-panel px-3 py-2 text-left font-semibold hover:border-accent aria-pressed:border-accent aria-pressed:bg-wash aria-pressed:text-accent sm:p-4">
            <span aria-hidden="true" className="font-serif text-xl">0{i + 1}</span>
            {label}
            <ChevronRight size={18} className="ml-auto shrink-0 group-aria-pressed:rotate-90" />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-semibold tracking-tight text-balance sm:text-3xl" aria-live="polite">{topic.question}</h2>
        <div role="group" aria-label="Reading view" className="flex w-full rounded-lg border border-hairline bg-panel p-1 sm:w-auto">
          {views.map(label => (
            <button key={label} aria-pressed={label === view}
              onClick={() => label !== view && pushAtlasView(href(topic.key, label))}
              className="min-h-11 flex-1 rounded-md px-1 text-xs font-semibold hover:underline aria-pressed:bg-accent aria-pressed:text-surface sm:px-3 sm:text-sm">{label}</button>
          ))}
        </div>
      </div>
      <p className="mt-3 mb-5 max-w-prose leading-relaxed text-ink-muted">{topic.context}</p>
      <div className="grid gap-5 md:grid-cols-2">
        {topic.pair.map(({ entry, pmid, study, receptor, mechanism, network }) => (
          <article key={entry.slug} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-hairline bg-panel shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
              <h3 className="font-serif text-2xl font-semibold">{entry.name}</h3>
              <span className="text-sm text-ink-muted tabular-nums">{entry.mass} Da</span>
            </div>
            <MapPreview entry={entry} eager onOpen={() => setDetail(entry)} />
            <div className="flex flex-1 flex-col gap-3 p-5 leading-relaxed">
              <div>
                <p className="text-micro text-accent">{study.design}</p>
                <h4 className="mt-1 text-lg font-semibold">{study.subject}</h4>
                <p className="text-sm text-ink-muted">{study.details}</p>
              </div>
              {view === 'Findings' && <p>{study.finding}</p>}
              {view === 'Mechanisms' && (
                <div>
                  <p className="font-semibold">{receptor}</p>
                  <p>{mechanism}</p>
                </div>
              )}
              {view === 'Structures' && (
                <div>
                  <p className="font-mono break-all">{entry.formula}</p>
                  <a className="reference-link" href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + entry.cid}>PubChem CID {entry.cid} ↗</a>
                </div>
              )}
              <p className="mt-auto border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink-muted">
                <strong className="block text-ink">Study limit</strong>{study.limit}
              </p>
              {network.length > 0 && (
                <div className="text-sm">
                  <p className="text-ink-muted">More verified records for {entry.name}. Each studied its own population.</p>
                  <ul className="flex flex-wrap gap-x-4">
                    {network.map(record => (
                      <li key={record.href}>
                        <Link className="inline-flex min-h-11 items-center text-accent hover:underline" href={record.href}>
                          {record.name} {record.kind === 'review' ? '(review)' : ''} →
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="border-t border-hairline px-5 pt-3 pb-1 text-sm">
              <p className="text-ink-muted">{study.citation}</p>
              <div className="flex flex-wrap justify-between gap-x-3 font-semibold text-accent">
                <a className="inline-flex min-h-11 items-center hover:underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'}>PMID {pmid} ↗</a>
                <Link className="inline-flex min-h-11 items-center hover:underline" href={returnHref('/catalog/' + entry.slug, '/research-atlas/questions' + search)}>{entry.name} →</Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-ink-muted">Research use only. Maps use independent scales and show heavy atoms only. Bond order and stereochemistry are omitted.</p>
        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-accent">
          <CopyComparison key={href(topic.key, view)} href={href(topic.key, view)} subject="research question" />
          <Link className="reference-button" href={mapHref(topic.pair.map(p => p.entry.slug))}>Compare maps →</Link>
        </div>
      </div>
      {detail && <LazyMapViewer entry={detail} onClose={() => setDetail(null)} />}
    </>
  )
}
