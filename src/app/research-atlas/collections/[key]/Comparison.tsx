'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import MapZoom from '@/components/graphics/MapZoom'
import { mapHref } from '@/lib/map-comparison'
import { atoms, type MapIdentity } from '@/lib/map-summary'

type Entry = MapIdentity & { profile: string }

export default function Comparison({ entries, initial }: { entries: Entry[]; initial: string[] }) {
  const [ids, setIds] = useState(initial)
  const pair = ids.map(id => entries.find(entry => entry.slug === id)!)
  const [a, b] = pair
  const delta = Math.abs(a.mass - b.mass)
  const swap = () => setIds([b.slug, a.slug])

  return (
    <section className="border-t border-hairline py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl sm:text-3xl">Compare structures</h2>
        <button type="button" className="reference-link min-h-11" onClick={swap}>⇄ Swap</button>
      </div>
      <div className="my-3 flex flex-wrap gap-3 text-xs text-ink-muted">
        {atoms.filter(([symbol]) => pair.some(entry => entry.formula.includes(symbol))).map(([symbol, label, color]) => (
          <span key={symbol} className="inline-flex items-center gap-1"><span className="size-2 rounded-full ring-1 ring-hairline-strong" style={{ backgroundColor: color }} />{label}</span>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-5">
        {pair.map((entry, i) => (
          <article key={i} className="min-w-0 overflow-hidden rounded-xl border border-hairline bg-panel">
            <select aria-label={'Compound ' + (i ? 'B' : 'A')} value={entry.slug}
              className="min-h-12 w-full bg-[#102e4b] px-1 font-serif text-base text-white focus-visible:-outline-offset-4 sm:px-4 sm:text-2xl"
              onChange={event => {
                const next = event.target.value
                if (next === ids[1 - i]) swap()
                else setIds(i ? [a.slug, next] : [next, b.slug])
              }}>
              {entries.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select>
            <MapZoom entry={entry}>
              <span className="relative mx-auto block aspect-[420/280] max-w-[360px] overflow-hidden">
                <Image unoptimized src={entry.path + '-map.svg'} width={420} height={540} alt={entry.name + ' heavy atom map'} className="absolute -top-[35.714%] w-full" />
              </span>
            </MapZoom>
            <div className="border-t border-hairline p-2 text-sm sm:p-4">
              <strong>{entry.mass.toLocaleString('en-US')} Da</strong>
              <div className="my-2 h-1 rounded-full bg-surface"><div className="h-full rounded-full bg-accent" style={{ width: entry.mass / 50 + '%' }} /></div>
              <div className="flex flex-wrap justify-between gap-2 text-accent">
                <Link href={'/catalog/' + entry.slug} className="hover:underline">Monograph →</Link>
                <a className="hover:underline" href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + entry.cid}>CID {entry.cid} ↗</a>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="my-4 flex flex-wrap justify-between gap-3 rounded-lg bg-accent/10 p-4">
        <p aria-live="polite">{(a.mass > b.mass ? a : b).name} is {Number(delta.toFixed(2)).toLocaleString('en-US')} Da heavier.</p>
        <Link className="font-semibold text-accent hover:underline" href={mapHref(ids)}>Open full comparison →</Link>
      </div>
      <p className="text-sm text-ink-muted">Mass bars share a 0–5,000 Da scale. Select a map to enlarge it. Maps are fitted independently and omit hydrogen atoms, bond order and stereochemistry.</p>
    </section>
  )
}
