'use client'

import { useRef, useState } from 'react'
import { normalizeCatalogQuery } from '@/lib/catalog-query'
import type { DiscoveryFields } from '@/lib/catalog-discovery'
import type { Peptide } from '@/lib/peptides'
import CatalogFloor from './CatalogFloor'
import Link from './HoverPrefetchLink'

type Suggestion = Pick<Peptide, 'slug' | 'name' | 'aliases'> & Pick<DiscoveryFields, 'floor'>

export default function HomeSearch({ entries }: { entries: Suggestion[] }) {
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const term = normalizeCatalogQuery(query)
  const matches = open && term ? entries.filter(entry =>
    [entry.name, entry.slug, ...entry.aliases ?? []].some(value => value.toLowerCase().includes(term)),
  ).sort((a, b) => Number(b.name.toLowerCase() === term) - Number(a.name.toLowerCase() === term)).slice(0, 4) : []

  return (
    <div className="relative mt-6" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        event.preventDefault()
        input.current?.focus()
        setOpen(false)
      }
    }}>
      <form action="/catalog" method="get" role="search" aria-label="Search the peptide catalog"
        className="relative flex gap-1 rounded-xl border border-[#709297] bg-white p-1.5 text-[#102c43] shadow-sm focus-within:ring-2 focus-within:ring-accent">
        <label htmlFor="home-search" className="sr-only">Name, alias, or sequence</label>
        <input id="home-search" ref={input} name="q" type="search" required placeholder="Name, alias or sequence"
          className="min-h-12 min-w-0 flex-1 px-1 text-base placeholder:text-[#526c77] sm:px-3"
          value={query} onFocus={() => setOpen(true)} onChange={event => {
            setQuery(event.target.value)
            setOpen(true)
          }} />
        <button className="min-h-12 rounded-lg bg-[#00635e] px-3 text-sm font-semibold text-white hover:underline sm:px-5">Search</button>
        <span className="sr-only" role="status">{open && term && `${matches.length} suggestions. Press Enter to search the full catalog.`}</span>
        {open && term && (
          <div className="absolute inset-x-0 top-full z-20 mt-1 divide-y divide-hairline rounded-lg border border-hairline bg-panel text-sm text-ink shadow-lg">
            {matches.map(entry => (
              <Link key={entry.slug} href={'/catalog/' + entry.slug}
                className="flex min-h-12 flex-wrap items-center justify-between gap-x-2 px-3 py-2 font-medium wrap-anywhere hover:underline">
                {entry.name}
                <CatalogFloor floor={entry.floor} />
              </Link>
            ))}
            <Link href={'/catalog?q=' + encodeURIComponent(query)} className="block min-h-11 px-3 py-3 font-semibold text-accent hover:underline">Search the full catalog →</Link>
          </div>
        )}
      </form>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink-muted sm:gap-x-4">
        Try
        {['Semaglutide', 'BPC-157', 'GHK-Cu'].map(name => (
          <button key={name} className="min-h-11 font-semibold text-accent underline underline-offset-4" onClick={() => {
            setQuery(name)
            input.current?.focus()
            setOpen(true)
          }}>{name}</button>
        ))}
      </div>
    </div>
  )
}
