'use client'

import Link from 'next/link'
import LinkedMaps from '../../LinkedMaps'
import { mapHref } from '@/lib/map-comparison'
import { returnHref } from '@/lib/return-trail'
import { pushAtlasView, useAtlasSearch, useScrollMemory } from '../../use-atlas-search'
import type { MapIdentity } from '@/lib/map-summary'

type Entry = MapIdentity & { profile: string }

// The selected pair lives in ?pair=, so Back from a monograph returns to the same two maps.
export default function Comparison({ entries, initial, path }: { entries: Entry[]; initial: string[]; path: string }) {
  const search = useAtlasSearch()
  const requested = new URLSearchParams(search).get('pair')?.split(',') ?? []
  const valid = requested.length === 2 && requested[0] !== requested[1] && requested.every(id => entries.some(e => e.slug === id))
  const ids = valid ? requested : initial
  const here = path + search
  useScrollMemory()
  function setIds(next: string[]) {
    pushAtlasView(path + '?pair=' + next.join(','), true)
  }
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
              <Link className="inline-flex min-h-11 items-center text-sm text-accent hover:underline" href={returnHref('/catalog/' + entry.slug, here)}>{entry.name} monograph →</Link>
            </div>
          ))}
        </div>
      </div>
      <div className="my-4 flex flex-wrap justify-between gap-3 rounded-lg bg-accent/10 p-4">
        <p aria-live="polite">{(a.mass > b.mass ? a : b).name} is {Number(delta.toFixed(2)).toLocaleString('en-US')} Da heavier.</p>
        <Link className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline" href={mapHref(ids)}>Open full comparison →</Link>
      </div>
      <p className="text-sm text-ink-muted">Mass bars share a 0–5,000 Da scale.</p>
    </section>
  )
}
