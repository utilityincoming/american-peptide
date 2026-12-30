import { memo, useState } from 'react'
import { deposits, type Site } from './fingerprint'
import { names } from './models'

const groups = {
  all: 'All',
  three: 'All three',
  two: 'Two only',
  one: 'One only',
  incomplete: 'Incomplete',
}
const shades = {
  three: 'bg-[#81dfcf]',
  two: 'bg-[#c3c4fa]',
  one: 'bg-[#ffc39e]',
  incomplete: 'bg-[#cbd5e1]',
}

function ContactFingerprint({ sites, active, ids, onPick }: {
  sites: Site[]
  active?: Site
  ids: string[]
  onPick: (site: Site, pdb: string) => void
}) {
  const [filter, setFilter] = useState<keyof typeof groups>('all')
  const visible = sites.filter(s => filter === 'all' || s.group === filter)
  const filters = Object.keys(groups) as (keyof typeof groups)[]
  return (
    <section aria-labelledby="fingerprint" className="mt-8 grid min-w-0 gap-5 border-y border-hairline py-6 lg:grid-cols-[2fr_3fr]">
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-widest text-ink-muted">GLP-1R · CHAIN R</p>
        <h2 id="fingerprint" tabIndex={-1} className="mt-1 scroll-mt-24 font-serif text-3xl">Contact fingerprint</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Each row marks a receptor position within 4 Å of at least one ligand. Choose a distance to highlight that position in both models. Choosing a third structure replaces B.
        </p>
        <div role="group" aria-label="Filter receptor positions" className="mt-4 flex flex-wrap gap-2">
          {filters.map(key => {
            const count = key === 'all' ? sites.length : sites.filter(s => s.group === key).length
            if (!count && key === 'incomplete') return null
            return (
              <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-hairline-strong px-3 text-sm hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/10">
                {key !== 'all' && <span aria-hidden className={'size-3 rounded-sm ' + shades[key]} />}
                {groups[key]} <span className="font-semibold tabular-nums">{count}</span>
              </button>
            )
          })}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
          Values show the shortest modeled heavy-atom distance in Å. A dash means no modeled contact within 4 Å.
          A question mark means the position is missing or unmatched.
        </p>
        <details className="mt-2 text-sm leading-relaxed text-ink-muted">
          <summary className="cursor-pointer py-3 font-medium text-accent">How positions are matched</summary>
          Positions must share the author residue number and amino acid on chain R.
          A missing structure or unmatched position makes the row incomplete. The counts include each receptor
          position once, even when several ligand residues contact it. Unresolved atoms can hide contacts.
          Distances describe geometry and cannot establish binding strength or clinical effects.
        </details>
      </div>
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-xs text-ink-muted">
          <span aria-live="polite">{visible.length} of {sites.length} positions</span>
          <span>Minimum distance (Å)</span>
        </div>
        <p className="mb-2 text-xs leading-relaxed text-ink-muted sm:hidden">
          {deposits.map(d => d.pdb + ' · ' + names[d.slug]).join(' / ')}
        </p>
        <div key={filter} role="region" aria-label="GLP-1R distances" tabIndex={0}
          className="max-h-[26rem] scroll-pt-20 overflow-auto rounded-md border border-hairline">
          <table className="w-full table-fixed border-separate border-spacing-0 text-center text-xs tabular-nums sm:text-sm">
            <caption className="sr-only">GLP-1R contacts by receptor position and ligand, in angstroms</caption>
            <thead className="sticky top-0 z-10 bg-surface">
              <tr>
                <th scope="col" className="w-[26%] border-b border-hairline px-1 py-2">Position</th>
                {deposits.map(entry => (
                  <th scope="col" key={entry.pdb} className="border-b border-hairline px-0.5 py-2">
                    <span className="hidden text-xs sm:block">{names[entry.slug]}</span>
                    <a href={'https://www.rcsb.org/structure/' + entry.pdb}
                      aria-label={names[entry.slug] + ' PDB ' + entry.pdb}
                      className="inline-flex min-h-7 items-center text-accent underline underline-offset-4">{entry.pdb}</a>
                    <span className="block text-xs font-normal text-ink-muted">
                      {ids[0] === entry.pdb ? 'View A' : ids[1] === entry.pdb ? 'View B' : 'Open in B'}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map(site => (
                <tr key={site.id} data-group={site.group} className={active === site ? 'bg-accent/15' : 'hover:bg-fill'}>
                  <th scope="row" className="border-b border-hairline px-1 font-medium">{site.label}</th>
                  {site.cells.map((cell, i) => {
                    const entry = deposits[i]
                    const nearest = cell?.hits[0]
                    return (
                      <td key={entry.pdb} className="border-b border-hairline p-0.5">
                        {nearest ? (
                          <button type="button" aria-label={site.label + ', ' + names[entry.slug] + ', ' + nearest.distance.toFixed(2) + ' Å, ' + groups[site.group]}
                            aria-pressed={active === site && ids.includes(entry.pdb)}
                            onClick={() => onPick(site, entry.pdb)}
                            className={'min-h-11 w-full rounded-sm font-medium text-[#081928] hover:underline aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-[#081928] ' + shades[site.group]}>
                            {nearest.distance.toFixed(2)}
                          </button>
                        ) : cell ? <span aria-label="No modeled contact" role="img">—</span>
                          : <span aria-label="Missing or unmatched" role="img">?</span>}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

export default memo(ContactFingerprint)
