import Link from 'next/link'
import BackbonePreview from './BackbonePreview'
import { readTrace } from './coordinates'
import { comparisonFor } from './handoffs'
import { entries, names, timelinePath } from './models'

export default async function ProfileStructures({ slug }: { slug: string }) {
  const records = entries.filter(e => e.slug === slug)
  const first = records[0]
  if (!first) return null

  // Only one backbone goes to the profile. Keep contacts and alternate
  // complexes in the full viewer, and keep source links if fetching fails.
  const trace = await readTrace(first)
  const name = names[first.slug]
  return (
    <section aria-labelledby="profile-3d" className="mt-6 grid items-center gap-5 rounded-md border border-hairline bg-fill p-4 sm:p-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {trace && (
        <BackbonePreview key={first.pdb} label={name + ' · ' + first.receptor + ' · ' + first.pdb}
          trace={{ peptide: trace.peptide, receptor: trace.receptor, receptorSplit: trace.receptorSplit }} />
      )}
      <div className={trace ? 'min-w-0' : 'md:col-span-2'}>
        <h3 id="profile-3d" className="font-serif text-2xl text-ink">Receptor complexes in 3D</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {trace ? 'The lines trace resolved backbone positions. Gaps mark breaks in the model.' : 'The preview is unavailable. You can still open the original records.'}
          {first.receptor === 'GHR' && ' These structures show the two extracellular receptor domains only.'}
        </p>
        <ul className="mt-3 divide-y divide-hairline">
          {records.map(entry => {
            const pair = comparisonFor(entry)
            return (
              <li key={entry.pdb} className="py-2 text-sm">
                <p className="font-medium">{entry.receptor} · {entry.method} · {entry.resolution} Å</p>
                <div className="flex flex-wrap items-center gap-x-4">
                  <a className="reference-link inline-flex min-h-11 items-center" href={'https://www.rcsb.org/structure/' + entry.pdb}>PDB {entry.pdb} ↗</a>
                  <a className="reference-link inline-flex min-h-11 items-center" href={'https://pubmed.ncbi.nlm.nih.gov/' + entry.pmid + '/'}>PMID {entry.pmid} ↗</a>
                </div>
                {pair && (
                  <Link className="inline-flex min-h-11 flex-wrap items-center gap-x-2 text-accent hover:underline" href={pair.href} prefetch={false}>
                    <span className="font-semibold">Explore in 3D →</span>
                    <span className="sr-only">{entry.pdb}</span>
                    <span>vs. {pair.other.slug !== slug && names[pair.other.slug] + ' '}{pair.other.receptor} ({pair.other.pdb})</span>
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
        <Link href={timelinePath + '?pdb=' + first.pdb} prefetch={false} className="reference-link inline-flex min-h-11 items-center text-sm">
          Structural evidence timeline →
        </Link>
      </div>
    </section>
  )
}
