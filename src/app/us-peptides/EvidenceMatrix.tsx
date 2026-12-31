'use client'

import { useState, useSyncExternalStore } from 'react'
import { POLICY_POINTS, TESTING_POINTS } from '@/lib/vendor-trust'

import type { testingCoverage } from './evidence-gap'

export type Entry = {
  id: string
  name: string
  score: number
  caveat: string | null
  testing: number
  policies: number
  evidence: Record<string, string>
  coverage: ReturnType<typeof testingCoverage>
  catalog: number
}

// Catalog counts and review dates are useful context, not testing or policy signals.
const rowGroup: Record<string, 'testing' | 'policy'> = {
  'Testing points': 'testing',
  'Independent testing': 'testing',
  'Lab named by supplier': 'testing',
  'Certificate of analysis (COA)': 'testing',
  'Batch COAs': 'testing',
  'COA lookup': 'testing',
  'Policy points': 'policy',
  'Reship policy': 'policy',
  'Refund policy': 'policy',
}

const query = '(max-width: 767px)'
function subscribe(update: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

export default function EvidenceMatrix({ entries }: { entries: Entry[] }) {
  const narrow = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
  const [pair, setPair] = useState([0, 1])
  const [excludeClaims, setExcludeClaims] = useState(false)
  const [different, setDifferent] = useState(false)
  const [order, setOrder] = useState('score')
  const paired = narrow && entries.length > 2
  const shown = paired ? pair.map(i => entries[i]) : [...entries]
  if (!paired) {
    if (order === 'name') shown.sort((a, b) => a.name.localeCompare(b.name, 'en'))
    if (order === 'catalog') shown.sort((a, b) => b.catalog - a.catalog)
  }
  const rows = Object.keys(entries[0].evidence)
    .map(label => ({ label, differs: shown.some(e => e.evidence[label] !== shown[0].evidence[label]) }))
    .filter(row => !different || row.differs)
  const select = 'min-h-11 min-w-0 rounded-lg border border-hairline-strong bg-surface px-2 text-sm'
  return (
    <section aria-labelledby="vendor-comparison">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6">
        <h2 id="vendor-comparison" tabIndex={-1} className="scroll-mt-[calc(var(--app-header-h,4rem)+1rem)] text-2xl font-semibold tracking-tight">Compare evidence</h2>
        {entries.length > 1 && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={different} onChange={e => setDifferent(e.target.checked)} className="size-4 accent-accent" />
            Show differences only
          </label>
        )}
        {!paired && (
          <select className={select} value={order} onChange={e => setOrder(e.target.value)} aria-label="Sort suppliers">
            <option value="score">Highest score</option>
            <option value="name">Name A–Z</option>
            <option value="catalog">Most catalog entries</option>
          </select>
        )}
      </div>
      {paired && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          {pair.map((selected, slot) => (
            <select key={slot} aria-label={`Supplier ${slot + 1}`} className={select} value={selected}
              onChange={e => setPair(pair.map((n, i) => i === slot ? Number(e.target.value) : n))}>
              {entries.map((e, i) => <option key={e.id} value={i} disabled={pair[1 - slot] === i}>{e.name}</option>)}
            </select>
          ))}
        </div>
      )}
      <p className="sr-only" role="status">{shown.map(e => e.name).join(', ')} · {rows.length} evidence rows</p>
      <table aria-labelledby="vendor-comparison" className="w-full table-fixed border-separate border-spacing-0 text-left text-xs [overflow-wrap:anywhere] sm:text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky top-[var(--app-header-h,4rem)] z-10 w-[30%] border-y border-hairline bg-surface py-3 text-ink-subtle md:w-1/4">Supplier</th>
            {shown.map(e => (
              <th key={e.id} scope="col" className="sticky top-[var(--app-header-h,4rem)] z-10 border-y border-hairline bg-surface px-1 py-2 md:px-4">
                <a className="inline-flex min-h-11 items-center text-accent underline underline-offset-4" href={`#record-${e.id}`}
                  onClick={() => {
                    const dossier = document.getElementById(`record-${e.id}`)?.closest("details")
                    if (dossier) dossier.open = true
                  }}>{e.name}</a>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="align-top">
            <th scope="row" className="py-4 pr-1 font-medium">Transparency score</th>
            {shown.map(e => (
              <td key={e.id} className="px-1 py-3 md:px-4">
                <strong className="text-2xl font-semibold tracking-tight tabular-nums sm:text-4xl">{e.score}</strong>/100
                {e.caveat && <span className="mt-1 block text-xs text-ink-subtle">{e.caveat}</span>}
                <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-fill-strong" aria-hidden>
                  <span className="bg-[var(--atlantic-tide)]" style={{ width: e.testing + '%' }} />
                  <span className="bg-[var(--accent-terra)]" style={{ width: e.policies + '%' }} />
                </div>
                <a href={`#score-${e.id}`} aria-label={`Explain score for ${e.name}`}
                  className="mt-1 inline-flex min-h-11 items-center text-accent underline underline-offset-4">
                  Explain score
                </a>
              </td>
            ))}
          </tr>
          {rows.map(({ label, differs }) => {
            const group = differs ? rowGroup[label] : undefined
            const edge = group === 'testing' ? 'border-[var(--atlantic-tide)]'
              : group === 'policy' ? 'border-[var(--accent-terra)]' : 'border-transparent'
            return (
              <tr key={label} className="even:bg-fill">
                <th scope="row" className="py-3 pr-1 font-medium" data-difference={group}>
                  <span className={`block border-l-2 pl-2 ${edge}`}>
                    {label}
                    {group && <span className="sr-only"> (differs across suppliers)</span>}
                  </span>
                </th>
                {shown.map(e => <td key={e.id} className="px-1 py-3 tabular-nums md:px-4">{e.evidence[label]}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!rows.length && <p className="py-4 text-sm">No differences in the evidence rows.</p>}
      <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-hairline py-4 text-sm">
        <span><span aria-hidden className="mr-2 inline-block size-2 rounded-full bg-[var(--atlantic-tide)]" />Testing · {TESTING_POINTS} possible</span>
        <span><span aria-hidden className="mr-2 inline-block size-2 rounded-full bg-[var(--accent-terra)]" />Policies · {POLICY_POINTS} possible</span>
        <span className="text-ink-muted">A line marks a difference in testing or policy.</span>
        <a href="#scoring-standard" className="text-accent underline underline-offset-4">How scoring works</a>
      </div>
      <p className="text-sm leading-relaxed text-ink-subtle">
        Vendor-stated means the supplier makes the claim. Undocumented means we found no supporting statement.
        Follow a score to see which policy terms earned points. Catalog entries count source cards and do not indicate stock.
      </p>
      <section aria-labelledby="gap-heading" className="mt-8 rounded-xl border border-hairline bg-fill p-4 md:p-6">
        <h2 id="gap-heading" className="text-2xl font-semibold tracking-tight">The Evidence Gap</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed">
          How much of each score rests on testing claims? Each mark represents one criterion.
          A checked certificate only supports the criteria the reviewer could confirm.
        </p>
        <label className="my-4 flex min-h-11 cursor-pointer items-center gap-3 border-y border-hairline py-3 text-sm font-medium">
          <input type="checkbox" className="size-4 shrink-0 accent-accent" checked={excludeClaims}
            onChange={event => setExcludeClaims(event.target.checked)} />
          Exclude testing claims without a checked supporting report
        </label>
        <p className="mb-5 text-sm text-ink-subtle">
          This scenario keeps policy points unchanged. Official scores and rankings stay the same.
        </p>
        <div className="grid gap-5 md:grid-cols-3">
          {shown.map(({ id, name, score, coverage }) => (
            <article key={id} className="min-w-0 rounded-lg border border-hairline bg-surface p-4">
              <h3 className="font-semibold">{name}</h3>
              <p className="mt-3 text-xs font-medium uppercase tracking-wider text-ink-subtle">
                {excludeClaims ? 'Hypothetical score' : 'Official score'}
              </p>
              <p className="my-1 text-3xl font-semibold tabular-nums">
                {excludeClaims ? score - coverage.excluded : score}
                <span className="text-sm font-normal"> / 100</span>
              </p>
              <p className="text-xs text-ink-subtle">{coverage.checked ? 'Certificate checked' : 'Certificates not verified'}</p>
              <p className="my-3 text-sm font-medium">
                {coverage.excluded} {excludeClaims ? 'points removed' : 'points from claims alone'}
              </p>
              <ul className="space-y-2 border-t border-hairline pt-3 text-sm">
                {coverage.checks.map(c => (
                  <li key={c.label} className="flex items-start gap-2">
                    <span aria-hidden className={`mt-1.5 size-2.5 shrink-0 rounded-full ${c.status === 'Report-backed'
                      ? 'bg-accent' : c.status === 'Claim only' ? 'bg-[var(--hue-orange)]' : 'border border-ink-subtle'}`} />
                    <span>{c.label} · {c.points} pts<span className="block text-xs text-ink-subtle">{c.status}</span></span>
                  </li>
                ))}
              </ul>
              <a href={`#history-${id}`} className="mt-2 inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4">
                Review history ↓
              </a>
            </article>
          ))}
        </div>
        <p role="status" className="sr-only">
          {excludeClaims ? 'Hypothetical scores' : 'Official scores'} · {shown.map(e =>
            e.name + ' ' + (excludeClaims ? e.score - e.coverage.excluded : e.score)).join(', ')}
        </p>
      </section>
    </section>
  )
}
