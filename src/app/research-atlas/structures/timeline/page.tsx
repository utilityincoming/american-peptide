import type { Metadata } from 'next'
import Link from 'next/link'
import { breadcrumbJsonLd } from '@/lib/schema'
import AtlasTrail from '../../AtlasTrail'
import { browsePath, names, path, timelinePath } from '../models'
import { papers, records } from './records'
import Timeline from './Timeline'

const title = 'Structural evidence timeline'
const description = 'Trace hormone–receptor structures from the original papers to their Protein Data Bank records. Compare publication, deposition and public release dates.'
export const metadata: Metadata = {
  title, description, alternates: { canonical: timelinePath },
  openGraph: { title, description, url: timelinePath, type: 'website' },
}

export default function Page() {
  const trail = [{ name: '3D structures', href: path }, { name: title }]
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Research atlas', path: '/research-atlas' },
    { name: '3D structures', path }, { name: title, path: timelinePath },
  ])
  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-8 sm:py-9">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <AtlasTrail items={trail} />
      <h1 className="mt-2 font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-muted">
        When did the paper appear, and when could readers inspect the coordinates?
        Select a structure to follow its record. Switch the date to reorder the timeline.
      </p>
      <Link href={browsePath} prefetch={false} className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
        Browse 3D structures →
      </Link>
      <Timeline />
      <section className="mt-8 border-t border-hairline pt-5 text-sm leading-relaxed">
        <h2 className="font-serif text-2xl">Reading the dates</h2>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Publication uses the journal or PubMed online date when available, otherwise the issue date.
          A deposit marks submission to the Protein Data Bank (PDB). Release marks the first public version
          of that entry. Papers can appear before deposition. One paper can cover several structures.
        </p>
        <p className="mt-2 max-w-3xl text-ink-muted">
          This timeline covers the {records.length} structures in the 3D atlas and their {Object.keys(papers).length} primary
          papers. Dates refer to these specific records. They do not establish discovery priority.
        </p>
        <details className="mt-2">
          <summary className="w-fit cursor-pointer py-3 font-medium text-accent">All dates and primary sources</summary>
          <ul className="divide-y divide-hairline">
            {[...records].sort((a, b) => a.released.localeCompare(b.released)).map(item => (
              <li key={item.pdb} className="py-3">
                <strong>{names[item.slug]} · {item.receptor}</strong> · {item.method} · {item.resolution} Å
                <p className="my-1 text-ink-muted">
                  Published {item.published} · Deposited {item.deposited} · Released {item.released}
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  <a className="reference-link" href={'https://www.rcsb.org/structure/' + item.pdb}>PDB {item.pdb} ↗</a>
                  <a className="reference-link" href={'https://pubmed.ncbi.nlm.nih.gov/' + item.pmid + '/'}>PMID {item.pmid} ↗</a>
                  <a className="reference-link wrap-anywhere" href={'https://doi.org/' + papers[item.pmid].doi}>{papers[item.pmid].journal} · {papers[item.pmid].doi} ↗</a>
                </div>
              </li>
            ))}
          </ul>
        </details>
        <Link className="inline-flex min-h-11 items-center text-accent hover:underline" href="/research-atlas/timeline" prefetch={false}>
          Follow clinical trials on the research timeline →
        </Link>
      </section>
    </div>
  )
}
