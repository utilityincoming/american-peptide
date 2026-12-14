'use client'

import Link from 'next/link'
import { useState } from 'react'
import LinkedMaps from '../../LinkedMaps'
import { mapHref } from '@/lib/map-comparison'
import type { MapIdentity } from '@/lib/map-summary'

type Entry = MapIdentity & { profile: string }

export default function Comparison({ entries, initial }: { entries: Entry[]; initial: string[] }) {
  const [ids, setIds] = useState(initial)
  const pair = ids.map(id => entries.find(entry => entry.slug === id)!)
  const [a, b] = pair
  const delta = Math.abs(a.mass - b.mass)

  return (
    <section className="border-t border-hairline py-6">
      <h2 className="mb-3 font-serif text-2xl sm:text-3xl">Compare structures</h2>
      <div className="overflow-hidden rounded-xl border border-hairline">
        <LinkedMaps entries={entries} pair={pair} onChange={setIds} />
        <div className="grid grid-cols-2 divide-x divide-hairline border-t border-hairline bg-panel">
          {pair.map(entry => (
            <div key={entry.slug} className="min-w-0 p-3 sm:px-5">
              <div className="mb-2 h-1 rounded-full bg-surface"><div className="h-full rounded-full bg-accent" style={{ width: entry.mass / 50 + '%' }} /></div>
              <Link className="text-sm text-accent hover:underline" href={'/catalog/' + entry.slug}>{entry.name} monograph →</Link>
            </div>
          ))}
        </div>
      </div>
      <div className="my-4 flex flex-wrap justify-between gap-3 rounded-lg bg-accent/10 p-4">
        <p aria-live="polite">{(a.mass > b.mass ? a : b).name} is {Number(delta.toFixed(2)).toLocaleString('en-US')} Da heavier.</p>
        <Link className="font-semibold text-accent hover:underline" href={mapHref(ids)}>Open full comparison →</Link>
      </div>
      <p className="text-sm text-ink-muted">Mass bars share a 0–5,000 Da scale.</p>
    </section>
  )
}
