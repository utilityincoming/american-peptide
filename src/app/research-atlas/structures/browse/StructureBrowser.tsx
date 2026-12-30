'use client'

import { memo, useState } from 'react'
import Save from '../../workspace/Save'
import { atlasItem } from '../../workspace/collection'
import Link from 'next/link'
import { useAtlasSearch, pushAtlasView } from '../../use-atlas-search'
import BackbonePreview, { type Backbone } from '../BackbonePreview'
import { entries, names, pairHref, timelinePath } from '../models'
import { browseHref, browseView, empty, facets, fingerprintHref, keys, results, toggle, type Id } from './discovery'

const Preview = memo(BackbonePreview)
const field = 'min-h-11 w-full min-w-0 rounded-md border border-hairline-strong bg-panel px-2 text-base text-ink'
const link = 'inline-flex min-h-11 items-center text-sm text-accent underline-offset-4 hover:underline'

export default function StructureBrowser({ previews }: { previews: { pdb: Id; backbone: Backbone | null }[] }) {
  const [query, setQuery] = useState('')
  const { filters, ids } = browseView(useAtlasSearch())
  const visible = results(filters, query)
  function select(id: Id) {
    pushAtlasView(browseHref(filters, toggle(ids, id)), true)
  }
  function clearFilters() {
    setQuery('')
    pushAtlasView(browseHref(empty, ids), true)
  }

  return (
    <>
      <div role="search" aria-label="Find experimental structures" className="mt-6 border-y border-hairline py-4">
        <div className="grid grid-cols-2 gap-3 text-sm font-medium sm:grid-cols-4 lg:grid-cols-[2fr_repeat(4,minmax(0,1fr))]">
          <label className="col-span-2 grid min-w-0 gap-1 sm:col-span-4 lg:col-span-1">
            Compound, receptor, PDB ID or PMID
            <input type="search" className={field} placeholder="Try GLP-1R or 7KI0" maxLength={100}
              autoComplete="off" spellCheck={false} value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          {keys.map(key => (
            <label key={key} className="grid min-w-0 gap-1">{facets[key].label}
              <select className={field} value={filters[key]} onChange={event =>
                pushAtlasView(browseHref({ ...filters, [key]: event.target.value }, ids), true)}>
                <option value="">Any</option>
                {facets[key].values.map(value => (
                  <option key={value} value={value}>{value}{key === 'resolution' && ' Å'}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
        <p role="status" className="tabular-nums text-ink-muted">{visible.length} of {entries.length} structures · {ids.length} selected</p>
        <button type="button" className={link} onClick={clearFilters}>Clear filters</button>
      </div>
      {ids.length > 0 && (
        <section aria-label="Selected structures" className="sticky top-20 z-10 mb-3 flex flex-wrap items-center gap-x-2 rounded-md border border-hairline-strong bg-panel px-2 py-1 text-sm sm:gap-x-4 sm:px-4">
          {ids.map((id, i) => (
            <button key={id} type="button" className="inline-flex min-h-11 items-center gap-1 font-mono hover:underline"
              aria-label={'Remove ' + id + ' from comparison'} onClick={() => select(id)}>
              <span className={'grid size-5 place-items-center rounded-full font-semibold text-[#081928] ' + (i ? 'bg-[#ffab85]' : 'bg-[#68e0ca]')}>{i ? 'B' : 'A'}</span>
              {id} <span aria-hidden>×</span>
            </button>
          ))}
          {ids.length === 2
            ? <Link href={pairHref(ids)} prefetch={false} className="ml-auto inline-flex min-h-11 items-center font-semibold text-accent hover:underline">Compare in 3D →</Link>
            : <span className="ml-auto text-ink-muted">Select a second structure</span>}
        </section>
      )}
      {!visible.length && (
        <div className="border-t border-hairline py-8">
          <h2 className="font-serif text-2xl">No matching structures</h2>
          <p className="mt-2 text-sm text-ink-muted">No atlas record matches this search and its filters. Other studies may exist. Try a different term or clear the filters. Your comparison selections will stay in place.</p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(entry => {
          const { pdb, slug, receptor } = entry
          const selected = ids.indexOf(pdb)
          const backbone = previews.find(p => p.pdb === pdb)?.backbone
          const contacts = fingerprintHref(entry)
          const label = names[slug] + ' · ' + receptor + ' · ' + pdb
          return (
            <article key={pdb} aria-label={label} className={'flex min-w-0 flex-col rounded-md border bg-panel p-3 [&_a]:scroll-mt-44 [&_input]:scroll-mt-44 ' +
              (selected < 0 ? 'border-hairline' : 'border-accent')}>
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="text-ink-muted">{entry.family}</span>
                <a href={'https://www.rcsb.org/structure/' + pdb} className={link + ' font-mono'}>PDB {pdb} ↗</a>
              </div>
              <h2 className="mb-3 font-serif text-2xl leading-tight tracking-tight">
                <Link href={'/catalog/' + slug + '#profile-3d'} prefetch={false} className="hover:underline">{names[slug]}</Link>
                <span className="text-ink-muted"> · {receptor}</span>
              </h2>
              <div className="mt-auto">
                {backbone ? <Preview trace={backbone} label={label} compact /> : (
                  <p className="grid min-h-48 place-items-center bg-fill p-4 text-sm">Preview unavailable. Open the PDB record for this structure.</p>
                )}
              </div>
              <dl className="my-3 flex flex-wrap justify-between gap-2 text-sm tabular-nums">
                <div><dt className="text-xs text-ink-muted">Method</dt><dd>{entry.method}</dd></div>
                <div><dt className="text-xs text-ink-muted">Resolution</dt><dd>{entry.resolution} Å</dd></div>
                <div><dt className="text-xs text-ink-muted">PDB release</dt><dd><time dateTime={entry.released}>{entry.released}</time></dd></div>
              </dl>
              <button type="button" aria-pressed={selected >= 0}
                disabled={selected < 0 && ids.length === 2} onClick={() => select(pdb)}
                className="min-h-11 scroll-mt-44 rounded-md border border-hairline-strong text-sm font-medium hover:border-accent disabled:cursor-not-allowed disabled:text-ink-muted aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent">
                {selected >= 0 ? 'Selected · ' + (selected ? 'B' : 'A') + ' ×' : ids.length === 2 ? 'Remove a selection first' : 'Select for comparison'}<span className="sr-only"> {pdb}</span>
              </button>
              <div className="mt-1 flex flex-wrap justify-between gap-x-2">
                <Save item={atlasItem([pdb])} label={'Save ' + pdb} />
                <a className={link} href={'https://pubmed.ncbi.nlm.nih.gov/' + entry.pmid + '/'}>PMID {entry.pmid} ↗</a>
                <Link className={link} href={timelinePath + '?pdb=' + pdb} prefetch={false}>Timeline →</Link>
                {contacts && <Link className={link} href={contacts} prefetch={false}>Fingerprint →</Link>}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
