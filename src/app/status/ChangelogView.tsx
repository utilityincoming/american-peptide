'use client'

import { useMemo, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { CHANGELOG, type ChangelogScope } from '@/lib/peptide-status'

const FILTERS: { id: 'all' | ChangelogScope; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'federal', label: 'Federal' },
  { id: 'state-board', label: 'State Board' },
  { id: 'carrier', label: 'Carrier' },
]

const SCOPE_LABEL: Record<ChangelogScope, string> = {
  federal: 'Federal',
  'state-board': 'State Board',
  carrier: 'Carrier',
}

export default function ChangelogView({ query }: { query: string }) {
  const [filter, setFilter] = useState<'all' | ChangelogScope>('all')

  const events = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CHANGELOG.filter((event) => (filter === 'all' ? true : event.scope === filter))
      .filter((event) => {
        if (!q) return true
        return [event.title, event.summary, event.scope, ...(event.states ?? [])].join(' ').toLowerCase().includes(q)
      })
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [filter, query])

  return (
    <section className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm md:p-7">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Policy changelog</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">Regulatory shifts</h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
        Chronological feed of federal, state-board, and carrier updates that change how a tracked
        peptide is classified or shipped.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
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

      {events.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-700">
          No changelog events match this filter and search.
        </p>
      ) : (
        <ol className="relative mt-8 space-y-6 border-l border-slate-300 pl-6">
          {events.map((event) => (
            <li key={event.id} className="relative">
              <span className="absolute -left-[1.9rem] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-slate-700" />
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {event.date} · {SCOPE_LABEL[event.scope]}
              </p>
              <h2 className="mt-1 text-base font-semibold text-slate-900">{event.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{event.summary}</p>
              <a
                href={event.source.url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-2"
              >
                {event.source.label}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
