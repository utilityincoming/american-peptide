'use client'

import Link from 'next/link'
import { useRef } from 'react'
import LocalImage from '@/components/LocalImage'
import SaveResearch from '@/components/SaveResearch'
import { networkId, networkPath, networkStudies, outcomeLabel, type NetworkRecord } from '@/lib/network-studies'
import { returnHref } from '@/lib/return-trail'
import { pushAtlasView, useAtlasSearch, useScrollMemory } from '../use-atlas-search'

const areas = [...new Set(networkStudies.map(t => t.area))]
const first = Math.min(...networkStudies.map(t => Number((t.start ?? String(t.year)).slice(0, 4))))
const span = Math.max(...networkStudies.map(t => t.year)) - first + 1
const years = Array.from({ length: span }, (_, i) => first + i)
const month = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const label = 'text-xs font-semibold uppercase tracking-wide text-ink-muted'
const row = 'grid w-full grid-cols-[35%_1fr] items-center text-left'
const link = 'inline-flex min-h-11 items-center text-sm text-accent hover:underline'

function position(date: string) {
  return 100 * (Date.parse(date) - Date.UTC(first, 0)) / (Date.UTC(first + span, 0) - Date.UTC(first, 0))
}

function kindLabel(t: NetworkRecord) {
  if (t.kind === 'review') return 'Systematic review'
  return 'Phase ' + t.phase + (t.nct ? '' : ' · not registered')
}

function describe(t: NetworkRecord) {
  if (t.start) return t.start + ' to ' + t.primary + ', citation year ' + t.year
  return (t.kind === 'review' ? 'Review' : 'Published before registry entry') + ', citation year ' + t.year
}

export default function Network() {
  const search = useAtlasSearch()
  const params = new URLSearchParams(search)
  const filter = areas.find(area => area === params.get('area')) ?? 'All'
  const visible = networkStudies.filter(t => filter === 'All' || t.area === filter)
  const active = visible.find(t => networkId(t) === params.get('trial')) ?? visible[0]
  const slug = active.compounds[0]
  const detail = useRef<HTMLElement>(null)
  const current = useRef<HTMLButtonElement>(null)
  useScrollMemory()
  const here = networkPath + search

  function select(area: string, trial: NetworkRecord) {
    const query = new URLSearchParams({ trial: networkId(trial) })
    if (area !== 'All') query.set('area', area)
    pushAtlasView(networkPath + '?' + query)
  }

  return (
    <>
      <div role="group" aria-label="Research area" className="my-5 flex flex-wrap justify-between gap-x-2 border-y border-hairline text-sm sm:justify-start sm:gap-x-7">
        {['All', ...areas].map(area => (
          <button type="button" key={area} aria-pressed={area === filter}
            className="min-h-12 cursor-pointer border-b-2 border-transparent hover:underline aria-pressed:border-[var(--crest-coral)] aria-pressed:text-accent"
            onClick={() => select(area, area === 'All' || active.area === area ? active : networkStudies.find(t => t.area === area)!)}>
            {area}
          </button>
        ))}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
        <section aria-label="Trial histories">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span className="h-1 w-5 rounded-full bg-[var(--crest-wave)]" />Start to primary completion
            <span className="ml-1 size-2 rotate-45 bg-[var(--crest-coral)]" />Citation year
            <span className="ml-1 size-2 rotate-45 border border-[var(--crest-coral)]" />Review or unregistered trial
          </div>
          {areas.filter(area => filter === 'All' || area === filter).map(area => {
            const trials = visible.filter(t => t.area === area)
            return (
              <div className="mt-4 rounded-xl border border-hairline bg-panel p-3 sm:p-5" key={area}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-xl sm:text-2xl">{area}</h2>
                  <span className="shrink-0 text-xs text-accent">{trials.length} {trials.length === 1 ? 'record' : 'records'}</span>
                </div>
                <div className={row + ' min-h-9 text-xs text-ink-muted'} aria-hidden="true">
                  Study
                  <div className="relative flex items-center">
                    {years.map((y, i) => i % 4 === 0 && <span key={y} className="absolute -translate-x-1/2" style={{ left: position(y + '-07-01') + '%' }}>{y}</span>)}
                  </div>
                </div>
                {trials.map(t => {
                  const id = networkId(t)
                  const chosen = active === t
                  const start = t.start ? position(t.start) : 0
                  return (
                    <button key={id} type="button" aria-pressed={chosen} ref={chosen ? current : undefined}
                      aria-describedby={'d-' + id} className={row + ' min-h-16 cursor-pointer border-t border-hairline text-sm hover:bg-fill aria-pressed:text-[var(--crest-coral)]'}
                      onClick={() => {
                        select(filter, t)
                        if (window.matchMedia('(width < 64rem)').matches) detail.current?.focus()
                      }}>
                      <span hidden id={'d-' + id}>{describe(t)}</span>
                      <span className="flex min-w-0 items-center gap-1.5 sm:gap-3">
                        <span className={'size-2.5 shrink-0 rounded-full border border-current ' + (chosen ? 'bg-current' : '')} />
                        <span className="min-w-0 wrap-anywhere">{t.name}<small className="block text-xs text-ink-muted">{kindLabel(t)}</small></span>
                      </span>
                      <span className="relative flex h-full items-center" aria-hidden="true">
                        {years.map(y => <span key={y} className="absolute h-full border-l border-hairline" style={{ left: position(y + '-07-01') + '%' }} />)}
                        {t.start && t.primary && <span className="absolute h-1.5 rounded-full bg-[var(--crest-wave)]" style={{ left: start + '%', width: position(t.primary) - start + '%' }} />}
                        <span className={'absolute size-2.5 -translate-x-1/2 rotate-45 ' + (t.start ? 'bg-[var(--crest-coral)]' : 'border-2 border-[var(--crest-coral)] bg-panel')} style={{ left: position(t.year + '-07-01') + '%' }} />
                      </span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </section>
        <article ref={detail} tabIndex={-1} className="min-w-0 scroll-mt-20 border-t-2 border-[var(--crest-wave)] pt-4">
          <p className={label} aria-live="polite">{active.name} · {kindLabel(active)} · {active.year}</p>
          <h2 className="mt-3 font-serif text-2xl leading-tight tracking-tight wrap-anywhere sm:text-3xl">{active.title}</h2>
          <p className="mt-2 text-sm text-ink-muted">{active.journal} · {active.kind === 'review' ? 'Review' : 'Primary paper'}</p>
          <div className="my-3 flex items-center gap-3">
            <LocalImage src={'/graphics/atlas/' + slug + '-thumb.svg'} alt="" width={54} height={54} className="shrink-0 rounded-full bg-white p-1" />
            <div>
              <p className="text-sm">{active.arms}</p>
              <div className="flex flex-wrap gap-x-4">
                <Link className={link} href={returnHref('/catalog/' + slug, here)}>View {slug} →</Link>
                <a className={link} href={'/graphics/atlas/' + slug + '-map.svg'}>{slug} map →</a>
              </div>
            </div>
          </div>
          <dl className="flex flex-wrap justify-between gap-2 border-y border-hairline py-3 text-sm">
            {active.start && active.primary ? (
              <>
                <div><dt className={label}>Start</dt><dd>{month.format(Date.parse(active.start))}</dd></div>
                <div><dt className={label}>Primary completion</dt><dd>{month.format(Date.parse(active.primary))}</dd></div>
              </>
            ) : (
              <div><dt className={label}>Registry</dt><dd>{active.kind === 'review' ? 'Not applicable' : 'None · predates registration'}</dd></div>
            )}
            <div><dt className={label}>Citation</dt><dd>{active.year}</dd></div>
          </dl>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-hairline py-3 text-sm">
            <div><dt className={label}>Study setting</dt><dd>{active.setting}</dd></div>
            <div><dt className={label}>Record verified</dt><dd><time dateTime={active.verified}>{day.format(Date.parse(active.verified))}</time></dd></div>
            <div className="col-span-2"><dt className={label}>Mechanism · {active.mechanism.compound}</dt><dd>{active.mechanism.label} · <span className="text-ink-muted">{active.mechanism.status}</span></dd></div>
          </dl>
          <h3 className={label + ' mt-4'}>Study context</h3>
          <p className="mt-1 mb-4 text-ink-muted">{active.context}</p>
          <figure className="mb-4 border-y border-hairline py-3">
            <figcaption className={label}>Result · {outcomeLabel[active.outcome.result]}</figcaption>
            <p className="mt-1 text-sm">{active.outcome.comparison}</p>
            <blockquote cite={'https://pubmed.ncbi.nlm.nih.gov/' + active.pmid + '/'} className="mt-2 font-serif text-lg leading-snug">
              “{active.outcome.quote}”
            </blockquote>
            <p className="mt-1 text-xs text-ink-muted">Authors’ words, PMID {active.pmid} abstract. A met endpoint applies to this comparison and population only.</p>
          </figure>
          <h3 className={label}>{active.kind === 'review' ? 'Outcomes pooled' : 'Primary outcome'}</h3>
          <p className="mt-1">{active.endpoint}</p>
          <div className="my-4 border-l-2 border-[var(--crest-coral)] pl-3">
            <h3 className={label}>Reading the evidence</h3>
            <p className="mt-1 text-ink-muted">{active.limitation}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4">
            {active.nct && <a className={link} href={'https://clinicaltrials.gov/study/' + active.nct}>{active.nct} →</a>}
            <a className={link} href={'https://pubmed.ncbi.nlm.nih.gov/' + active.pmid + '/'}>PMID {active.pmid} →</a>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 border-t border-hairline">
            <SaveResearch key={networkId(active)} kind="article" title={active.title} value={active.pmid} studyName={active.name} />
            <Link className={link} href="/workspace#evidence-map">Open evidence map →</Link>
          </div>
          <button type="button" className="min-h-11 text-accent lg:hidden" onClick={() => current.current?.focus()}>↑ Back to trials</button>
        </article>
      </div>
    </>
  )
}
