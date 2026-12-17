'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import LocalImage from '@/components/LocalImage'
import Sources from './Sources'
import { useAtlasSearch } from '../use-atlas-search'
import ComparisonControls, { changeView } from './ComparisonControls'
import { compareTrials, comparisonFrom, compounds, trials, yearPosition, type Trial } from './trials'

const first = Number(trials[0].start.slice(0, 4))
const last = Math.max(...trials.map(t => t.year))
const years = Array.from({ length: last - first + 1 }, (_, i) => first + i)
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const position = (year: number) => (year - first) * 100 / years.length + '%'
const row = 'min-h-11 w-full grid-cols-[40%_1fr] items-center border-b border-hairline px-2 text-left text-sm sm:grid-cols-[32%_1fr]'
const label = 'text-xs font-semibold uppercase tracking-wide text-ink-muted'

function StudyDetails({ trial, compare }: { trial: Trial; compare: boolean }) {
  const [stage, setStage] = useState(1)
  const milestones = [
    ['Study start', date.format(Date.parse(trial.start)), 'The first participant enrolled in the study.'],
    ['Primary completion', date.format(Date.parse(trial.primary)), 'Researchers collected the final data for the primary outcome. Follow-up may have continued.'],
    ['Citation year', trial.year, 'The diamond marks the citation year. It does not indicate the exact publication date.'],
  ] as const
  return (
    <>
      <p className={label}>{trial.name} · Phase {trial.phase} · {trial.comparator}</p>
      <h2 className="mt-3 font-serif text-2xl leading-tight tracking-tight sm:text-3xl">{trial.title}</h2>
      <p className="mt-2 text-sm text-ink-muted">Primary paper · {trial.journal} · {trial.citation}</p>
      <div className="flex flex-wrap gap-x-4">
        {trial.compounds.map(slug => (
          <Link key={slug} href={'/catalog/' + slug} className="inline-flex min-h-11 items-center gap-2 text-sm text-accent capitalize hover:underline">
            {compare && <LocalImage src={'/graphics/atlas/' + slug + '-thumb.svg'} width={36} height={36} alt="" className="rounded-full bg-white p-1" />}
            {slug} →
          </Link>
        ))}
      </div>
      <div role="group" aria-label="Study milestones" className="mt-3 grid grid-cols-[1fr_1.3fr_1fr]">
        {milestones.map(([key, value], i) => (
          <button key={key} type="button" aria-pressed={i === stage} onClick={() => setStage(i)}
            className="cursor-pointer border-b-2 border-hairline py-2 text-sm hover:bg-fill aria-pressed:border-accent aria-pressed:bg-fill aria-pressed:text-accent">
            <span className="block text-xs font-medium">{key}</span>{value}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted" aria-live="polite">{milestones[stage][2]}</p>
      <dl className="my-4 space-y-3">
        <div>
          <dt className={label}>Study population</dt>
          <dd className="mt-1 leading-relaxed">{trial.context}</dd>
        </div>
        <div>
          <dt className={label}>Primary outcomes</dt>
          <dd className="mt-1 leading-relaxed">{trial.endpoint}</dd>
        </div>
      </dl>
      <div className="mb-2 border-l-2 border-[var(--crest-coral)] pl-3">
        <h3 className={label}>Reading the results</h3>
        <p className="mt-1 leading-relaxed text-ink-muted">{trial.limitation}</p>
      </div>
      <Sources trial={trial} />
    </>
  )
}

export default function Timeline() {
  const [compound, setCompound] = useState('')
  const [year, setYear] = useState('')
  const [secondary, setSecondary] = useState(false)
  const [selected, setSelected] = useState('NCT05822830')
  const [expanded, setExpanded] = useState(false)
  const detail = useRef<HTMLElement>(null)
  const current = useRef<HTMLButtonElement>(null)
  const pair = comparisonFrom(useAtlasSearch())
  const groups = pair && compareTrials(pair.left, pair.right, pair.phase)
  const rows = groups ? [...groups.shared, ...groups.first, ...groups.second] : trials.filter(t => (!compound || t.compounds.includes(compound)) &&
    (!year || t.year === Number(year)) && (!secondary || t.secondary))
  const active = rows.find(t => t.nct === selected) ?? rows[0]
  const offset = Math.max(0, Math.min(rows.indexOf(active) - 2, rows.length - 5))

  function trialRow(t: Trial, index: number, color = 'bg-[var(--crest-wave)]') {
    const start = yearPosition(t.start)
    const end = yearPosition(t.primary)
    const chosen = active === t
    return (
      <button type="button" key={t.nct} ref={chosen ? current : undefined} aria-pressed={chosen}
        aria-describedby={'dates-' + t.nct}
        className={row + ' cursor-pointer hover:bg-fill aria-pressed:bg-fill aria-pressed:text-accent ' +
          (!pair && !expanded && (index < offset || index >= offset + 5) ? 'hidden lg:grid' : 'grid')}
        onClick={() => {
          setSelected(t.nct)
          if (window.matchMedia('(width < 64rem)').matches) detail.current?.focus()
        }}>
        <span hidden id={'dates-' + t.nct}>Phase {t.phase}, {t.start} to {t.primary}, citation year {t.year}</span>
        <span className="flex flex-wrap items-center justify-between gap-x-1 pr-2">
          {t.name}
          {pair && !t.name.endsWith('phase ' + t.phase) && <span aria-hidden="true" className="text-xs text-ink-muted">P{t.phase}</span>}
        </span>
        <span className="relative flex h-full items-center" aria-hidden="true">
          {years.map(y => <span key={y} className="absolute h-full border-l border-hairline" style={{ left: position(y + .5) }} />)}
          <span className={'absolute h-1.5 rounded-full ' + color} style={{ left: position(start), width: (end - start) * 100 / years.length + '%' }} />
          <span className="absolute size-2.5 -translate-x-1/2 rotate-45 bg-[var(--crest-coral)]" style={{ left: position(t.year + .5) }} />
        </span>
      </button>
    )
  }

  function group(title: string, items: Trial[], color: string) {
    return (
      <div>
        <h2 className="mt-3 flex items-center gap-2 py-1 font-semibold">
          <span className={'size-2 rounded-full ' + color} />
          <span className="first-letter:uppercase">{title}</span>
          <span className="ml-auto text-xs font-normal text-ink-muted">{items.length} {items.length === 1 ? 'trial' : 'trials'}</span>
        </h2>
        {items.map((trial, index) => trialRow(trial, index, color))}
        {!items.length && <p className="py-2 text-sm text-ink-muted">{title === 'Head-to-head'
          ? 'No direct comparison in this selection.'
          : 'No other trials in this selection.'}</p>}
      </div>
    )
  }

  return (
    <>
      <div role="group" aria-label="Timeline view" className="mt-3 flex gap-5 text-sm">
        <button type="button" aria-pressed={!pair} onClick={() => pair && changeView()}
          className="min-h-11 cursor-pointer border-b-2 border-transparent text-accent aria-pressed:border-[var(--crest-coral)]">All studies</button>
        <button type="button" aria-pressed={!!pair} onClick={() => !pair && changeView('semaglutide', 'tirzepatide')}
          className="min-h-11 cursor-pointer border-b-2 border-transparent text-accent aria-pressed:border-[var(--crest-coral)]">Compare compounds</button>
      </div>
      {pair ? (
        <>
          <ComparisonControls {...pair} />
          <p className="mb-4 text-sm text-ink-muted">Each shared trial appears once. Other studies may include comparators outside this pair. Trial counts cannot establish relative effectiveness.</p>
        </>
      ) : (
        <div className="my-5 flex flex-wrap items-center justify-between gap-x-3 border-y border-hairline text-sm">
          <div role="group" aria-label="Compound" className="flex w-full flex-wrap justify-between gap-x-2 sm:w-auto sm:gap-x-5">
            {['', ...compounds].map(slug => (
              <button type="button" key={slug} aria-pressed={compound === slug} onClick={() => setCompound(slug)}
                className="min-h-11 cursor-pointer border-b-2 border-transparent capitalize hover:underline aria-pressed:border-[var(--crest-coral)] aria-pressed:text-accent">
                {slug || 'All'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 py-1">
            <select className="min-h-11 rounded-md border border-hairline bg-panel px-2" aria-label="Citation year" value={year} onChange={e => setYear(e.target.value)}>
              <option value="">All years</option>
              {years.filter(y => trials.some(t => t.year === y)).reverse().map(y => <option key={y}>{y}</option>)}
            </select>
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input type="checkbox" checked={secondary} onChange={e => setSecondary(e.target.checked)} />
              Linked secondary analysis
            </label>
          </div>
        </div>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
        <section aria-label="Trial chronology">
          <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
            <strong role="status">{rows.length} {rows.length === 1 ? 'trial' : 'trials'}{groups && ' · ' + groups.shared.length + ' shared'}</strong>
            {!pair && rows.length > 5 && (
              <button type="button" aria-expanded={expanded} aria-controls="trial-list" onClick={() => setExpanded(!expanded)} className="min-h-11 text-accent lg:hidden">
                {expanded ? 'Collapse list' : 'Expand list'}
              </button>
            )}
            <div className="flex w-full flex-wrap items-center gap-x-2 text-xs text-ink-muted sm:w-auto">
              <span className="h-1 w-5 rounded-full bg-[var(--crest-wave)]" />Start to primary completion
              <span className="ml-1 size-2 rotate-45 bg-[var(--crest-coral)]" />Citation year
            </div>
          </div>
          <div className={'grid ' + row} aria-hidden="true">
            <span className={label}>{pair ? 'Trial · phase' : 'Trial'}</span>
            <div className="relative flex items-center text-xs text-ink-muted">
              {years.map((y, i) => i % 2 === 0 && <span key={y} className="absolute -translate-x-1/2" style={{ left: position(y + .5) }}>{y}</span>)}
            </div>
          </div>
          <div id="trial-list">
            {!active ? null : pair && groups ? (
              <>
                {group('Head-to-head', groups.shared, 'bg-[var(--crest-coral)]')}
                {group(pair.left, groups.first, 'bg-[var(--crest-wave)]')}
                {group(pair.right, groups.second, 'bg-accent')}
              </>
            ) : rows.map((trial, index) => trialRow(trial, index))}
          </div>
          {!active && (
            <div className="py-4">
              <p>No trials match these filters.</p>
              <button type="button" className="min-h-11 cursor-pointer text-accent" onClick={() => {
                if (pair) return changeView(pair.left, pair.right)
                setCompound('')
                setYear('')
                setSecondary(false)
              }}>{pair ? 'Show all phases' : 'Show all trials'}</button>
            </div>
          )}
        </section>
        {active && (
          <article ref={detail} tabIndex={-1} className="min-w-0 scroll-mt-20 border-t-2 border-[var(--crest-wave)] pt-4 lg:sticky lg:top-20">
            <StudyDetails trial={active} compare={!!pair} />
            <button type="button" className="min-h-11 text-accent lg:hidden" onClick={() => current.current?.focus()}>↑ Back to trials</button>
          </article>
        )}
      </div>
    </>
  )
}
