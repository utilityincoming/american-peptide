'use client'

import { useMemo, useState } from 'react'
import StatusPill from './StatusPill'
import {
  FEDERAL_LABEL,
  PEPTIDE_RULES,
  federalTone,
  matchesDirectoryFilter,
  type DirectoryFilter,
  type PeptideRule,
} from '@/lib/peptide-status'

const FILTERS: { id: DirectoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'fda-approved', label: 'FDA Approved' },
  { id: 'hhs-oct-2026', label: 'HHS Oct 2026 Policy' },
  { id: 'category-1', label: 'Category 1' },
  { id: 'restricted', label: 'Restricted / High Risk' },
]

type SortKey = 'name' | 'federalLabel' | 'lastUpdated'

export default function DirectoryView({ query }: { query: string }) {
  const [filter, setFilter] = useState<DirectoryFilter>('all')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = PEPTIDE_RULES.filter((p) => matchesDirectoryFilter(p, filter)).filter((p) => {
      if (!q) return true
      return [p.name, p.form, p.route, p.displayLabel, p.caveat, p.federalLabel].join(' ').toLowerCase().includes(q)
    })
    return [...filtered].sort((a, b) => compare(a, b, sortKey, sortDir))
  }, [filter, query, sortKey, sortDir])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  return (
    <section className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm md:p-7">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Peptide directory</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">Federal pathway table</h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
        Filter by pathway, then sort by name, federal status, or last update. State overrides appear
        on the lookup card and state drawer.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Directory filters">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={`min-h-11 rounded-full border px-3 text-sm ${
              filter === item.id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-700">
          No peptides match this filter and search.
        </p>
      ) : (
        <>
          <ul className="mt-5 space-y-3 md:hidden">
            {rows.map((row) => (
              <li key={row.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{row.name}</p>
                    <p className="text-sm text-slate-700">
                      {row.form} · {row.route}
                    </p>
                  </div>
                  <StatusPill tone={federalTone(row.federalStatus)} label={FEDERAL_LABEL[row.federalStatus]} />
                </div>
                <p className="mt-2 text-sm text-slate-700">{row.caveat}</p>
                <p className="mt-2 text-xs text-slate-600">
                  503A {row.eligible503A ? 'eligible' : 'not eligible'} · 503B {row.eligible503B ? 'eligible' : 'not eligible'} · Updated {row.lastUpdated}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-5 hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
            <table className="min-w-[860px] w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
                <tr>
                  <SortHeader label="Name" active={sortKey === 'name'} dir={sortDir} onClick={() => toggleSort('name')} />
                  <th className="whitespace-nowrap px-3 py-3 font-semibold">Form / Salt</th>
                  <th className="whitespace-nowrap px-3 py-3 font-semibold">Route</th>
                  <SortHeader
                    label="Federal Status"
                    active={sortKey === 'federalLabel'}
                    dir={sortDir}
                    onClick={() => toggleSort('federalLabel')}
                  />
                  <th className="whitespace-nowrap px-3 py-3 font-semibold">503A Eligible</th>
                  <th className="whitespace-nowrap px-3 py-3 font-semibold">503B Eligible</th>
                  <th className="px-3 py-3 font-semibold">Key Caveat</th>
                  <SortHeader
                    label="Last Updated"
                    active={sortKey === 'lastUpdated'}
                    dir={sortDir}
                    onClick={() => toggleSort('lastUpdated')}
                  />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-200 align-top">
                    <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-900">{row.name}</td>
                    <td className="px-3 py-3 text-slate-700">{row.form}</td>
                    <td className="px-3 py-3 text-slate-700">{row.route}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <StatusPill tone={federalTone(row.federalStatus)} label={FEDERAL_LABEL[row.federalStatus]} />
                    </td>
                    <td className="px-3 py-3 text-slate-700">{row.eligible503A ? 'Yes' : 'No'}</td>
                    <td className="px-3 py-3 text-slate-700">{row.eligible503B ? 'Yes' : 'No'}</td>
                    <td className="px-3 py-3 text-slate-700">{row.caveat}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700">{row.lastUpdated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}

function compare(a: PeptideRule, b: PeptideRule, key: SortKey, dir: 'asc' | 'desc') {
  const left = a[key]
  const right = b[key]
  const result = left.localeCompare(right)
  return dir === 'asc' ? result : -result
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
}: {
  label: string
  active: boolean
  dir: 'asc' | 'desc'
  onClick: () => void
}) {
  return (
    <th className="whitespace-nowrap px-3 py-3 font-semibold" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center gap-1">
        {label}
        {active ? (dir === 'asc' ? ' ↑' : ' ↓') : ''}
      </button>
    </th>
  )
}
