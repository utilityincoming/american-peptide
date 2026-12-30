'use client'

import Save from '../../workspace/Save'
import { atlasItem } from '../../workspace/collection'
import Link from 'next/link'
import { useRef } from 'react'
import CopyComparison from '@/components/CopyComparison'
import { pushAtlasView, useAtlasSearch } from '../../use-atlas-search'
import { comparisonFor } from '../handoffs'
import { comparisons, names, timelinePath } from '../models'
import { datesFor, milestones, papers, stages, timelineHref, timelineView, type Structure } from './records'

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const control = 'min-h-11 min-w-0 rounded-md border border-hairline-strong bg-panel px-2 text-sm text-ink'
const link = 'inline-flex min-h-11 items-center text-sm font-medium text-accent underline-offset-4 hover:underline'
const symbols = {
  published: 'rotate-45 bg-[var(--crest-coral)]',
  deposited: 'rounded-full border-2 border-current bg-panel',
  released: 'bg-[var(--crest-wave)]',
}

function RecordDetail({ record }: { record: Structure }) {
  const paper = papers[record.pmid]
  const pair = comparisonFor(record)
  const dates = datesFor(record)
  const span = dates[2].day - dates[0].day
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{record.family} · PDB {record.pdb}</p>
      <h2 className="mt-2 font-serif text-3xl leading-tight tracking-tight">
        {names[record.slug]} <span className="text-ink-muted">· {record.receptor}</span>
      </h2>
      <p className="mt-2 text-sm text-ink-muted">{record.method} · {record.resolution} Å · Ligand {record.ligand} · {record.chains === 'BC' ? 'Receptor domains B and C' : 'Receptor R'}</p>
      <figure className="my-4 border-y border-hairline py-4">
        <figcaption className="mb-3 flex flex-wrap justify-between gap-1 text-sm font-medium">
          <span>Archive and paper dates</span><span className="tabular-nums text-ink-muted">{span} days total</span>
        </figcaption>
        <ol className="space-y-3">
          {dates.map(({ stage, day, date: iso }) => (
            <li key={stage} className="grid grid-cols-[6rem_1fr_6rem] items-center gap-2 text-xs tabular-nums sm:grid-cols-[7rem_1fr_7rem] sm:gap-4 sm:text-sm">
              <span>{milestones[stage]}</span>
              <span aria-hidden className="relative mx-1 h-px bg-[var(--hairline-strong)]">
                <span className={'absolute top-0 size-3 -translate-x-1/2 -translate-y-1/2 ' + symbols[stage]}
                  style={{ left: (day - dates[0].day) * 100 / Math.max(1, span) + '%' }} />
              </span>
              <time dateTime={iso} className="text-right">{date.format(Date.parse(iso))}</time>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          The scale runs from the earliest to the latest date for {record.pdb}.
        </p>
      </figure>
      <p className="text-sm text-ink-muted">{paper.author} et al. · <cite>{paper.journal}</cite></p>
      <a className="mt-1 block text-base font-medium leading-snug text-ink underline decoration-[var(--hairline-strong)] underline-offset-4 hover:text-accent"
        href={'https://doi.org/' + paper.doi}>{paper.title} ↗</a>
      {record.pdb === '1HWG' && (
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          This paper also reports the native 1∶2 complex shown here. The 2.9 Å value in its title refers to the mutant.
        </p>
      )}
      <div className="flex flex-wrap gap-x-5">
        <a className={link} href={'https://pubmed.ncbi.nlm.nih.gov/' + record.pmid + '/'}>PMID {record.pmid} ↗</a>
        <a className={link} href={'https://www.rcsb.org/structure/' + record.pdb}>PDB {record.pdb} ↗</a>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
        <Save item={atlasItem([record.pdb])} label={'Save ' + record.pdb} />
        {pair && <Link className="reference-button min-h-11" href={pair.href} prefetch={false}>Compare in 3D →</Link>}
        <Link className={link} href={'/catalog/' + record.slug + '#profile-3d'} prefetch={false}>Compound profile →</Link>
      </div>
    </>
  )
}

export default function Timeline() {
  const { filters, receptors, visible, selected, groups, paperCount } = timelineView(useAtlasSearch())
  const { by, family, receptor } = filters
  const detail = useRef<HTMLElement>(null)
  const current = useRef<HTMLButtonElement>(null)
  const href = timelineHref(filters, selected.pdb)
  function choose(item: Structure) {
    if (item.pdb !== selected.pdb) pushAtlasView(timelineHref(filters, item.pdb))
    if (window.matchMedia('(width < 64rem)').matches) detail.current?.focus()
  }

  return (
    <>
      <div className="mt-6 flex flex-wrap items-end gap-3 border-y border-hairline py-3">
        <div role="group" aria-label="Order timeline by" className="flex w-full flex-wrap gap-1 lg:w-auto">
          {stages.map(stage => (
            <button key={stage} type="button" aria-pressed={stage === by}
              className="min-h-11 flex-auto rounded-md border border-hairline px-2 text-sm hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent sm:px-3"
              onClick={() => {
                if (stage !== by) pushAtlasView(timelineHref({ ...filters, by: stage }, selected.pdb))
              }}>{milestones[stage]}</button>
          ))}
        </div>
        <label className="grid min-w-0 flex-1 gap-1 text-xs text-ink-muted sm:max-w-52">Family
          <select value={family} className={control} onChange={e =>
            pushAtlasView(timelineHref({ by, family: e.target.value, receptor: '' }))}>
            <option value="">All families</option>
            {comparisons.map(c => <option key={c.family}>{c.family}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 flex-1 gap-1 text-xs text-ink-muted sm:max-w-44">Receptor
          <select value={receptor} className={control} onChange={e =>
            pushAtlasView(timelineHref({ ...filters, receptor: e.target.value }))}>
            <option value="">All receptors</option>
            {receptors.map(r => <option key={r}>{r}</option>)}
          </select>
        </label>
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 text-sm text-accent sm:ml-auto sm:w-auto">
          <button type="button" className="min-h-11 hover:underline" onClick={() => pushAtlasView(timelinePath)}>Reset</button>
          <CopyComparison key={href} href={href} subject="timeline" />
        </div>
      </div>
      <p role="status" className="my-4 text-sm text-ink-muted">
        {paperCount} {paperCount === 1 ? 'paper' : 'papers'} · {visible.length} {visible.length === 1 ? 'structure' : 'structures'} · {milestones[by]} · Earliest first
      </p>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1fr] lg:gap-12">
        <section aria-label="Structural chronology" className="min-w-0 lg:row-start-1">
          <ol className="ml-1 border-l border-hairline-strong">
            {groups.map((group, i) => {
              const first = group[0]
              const year = first[by].slice(0, 4)
              return (
                <li className="relative pl-5" data-chronology-event={first[by]} key={by === 'published' ? first.pmid : first.pdb}>
                  {(!i || groups[i - 1][0][by].slice(0, 4) !== year) && (
                    <div className="relative flex items-center gap-4 pb-1 pt-2">
                      <span aria-hidden className="absolute -left-5 size-2.5 -translate-x-1/2 rounded-full bg-accent" />
                      <span className="font-serif text-2xl tabular-nums">{year}</span>
                      <span aria-hidden className="h-px flex-1 bg-hairline" />
                    </div>
                  )}
                  <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-x-2 py-2 text-sm">
                    <time className="tabular-nums text-ink-muted" dateTime={first[by]}>{dayMonth.format(Date.parse(first[by]))}</time>
                    <div className="min-w-0">
                      <p className="font-medium">{names[first.slug]} <span className="font-normal text-ink-muted">· {papers[first.pmid].author} et al.</span></p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {group.map(item => (
                          <button type="button" key={item.pdb} aria-pressed={selected === item}
                            ref={selected === item ? current : undefined} aria-controls="structure-details"
                            onClick={() => choose(item)}
                            className="min-h-11 scroll-mt-24 rounded-md border border-hairline px-2 text-sm hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent">
                            {item.receptor} · <span className="font-mono text-xs">{item.pdb}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
        <article id="structure-details" ref={detail} tabIndex={-1} aria-label="Selected structure"
          className="row-start-1 min-w-0 scroll-mt-20 border-t-2 border-[var(--crest-wave)] pt-4 lg:sticky lg:top-20 lg:col-start-2">
          <RecordDetail record={selected} />
          <button type="button" className={link + ' lg:hidden'} onClick={() => current.current?.focus()}>↓ Back to selected structure</button>
        </article>
      </div>
    </>
  )
}
