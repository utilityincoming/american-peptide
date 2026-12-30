import type { Metadata } from 'next'
import Link from 'next/link'
import { breadcrumbJsonLd } from '@/lib/schema'
import { browsePath, entries, names, path, timelinePath } from './models'
import { readTrace } from './coordinates'
import Viewer from './Viewer'

const title = '3D hormone–receptor atlas'
const description = 'Compare experimental incretin, melanocortin, growth hormone and somatostatin complexes. Explore receptor chains, residue contacts and original PDB records.'
export const metadata: Metadata = { title, description, alternates: { canonical: path } }

export default async function Structures() {
  const models = await Promise.all(entries.map(async entry => ({
    ...entry, name: names[entry.slug],
    targets: Array.from(new Set(entries.filter(m => m.slug === entry.slug).map(m => m.receptor))),
    citation: { label: 'PMID ' + entry.pmid, href: 'https://pubmed.ncbi.nlm.nih.gov/' + entry.pmid + '/' },
    trace: await readTrace(entry),
  })))
  const breadcrumb = breadcrumbJsonLd([{ name: 'Research atlas', path: '/research-atlas' }, { name: title, path }])
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <Link href="/research-atlas" className="reference-link">← Research atlas</Link>
      <h1 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-muted">
        Explore 12 experimental structures across four hormone families. Choose a pair, then select a colored
        dot to see which receptor residues are nearby.
      </p>
      <div className="flex flex-wrap gap-x-5 text-sm font-medium text-accent">
        <Link href={browsePath} prefetch={false} className="inline-flex min-h-11 items-center hover:underline">Browse 3D structures →</Link>
        <Link href={timelinePath} prefetch={false} className="inline-flex min-h-11 items-center hover:underline">Structural evidence timeline →</Link>
      </div>
      <Viewer models={models} />
      <details className="mt-5 border-t border-hairline text-sm leading-relaxed">
        <summary className="cursor-pointer py-4 font-semibold">How to read these models</summary>
        <p className="max-w-3xl">The colored trace follows the ligand. Pale traces show receptor chains, labeled with their original PDB identifiers.
          The trace skips gaps and omits side chains, attached lipids, other proteins and unresolved residues.
          Coverage compares modeled ligand alpha carbons with deposited polymer positions, which can include
          terminal groups or omit residues. This count can differ from the complete hormone sequence.</p>
        <p className="mt-2 max-w-3xl">A dashed line connects two alpha carbons when the closest modeled non-hydrogen
          atoms of those residues are within 4 Å, including side chains. The distance label gives that minimum,
          not the length of the line. This geometric cutoff does not establish a bond or binding strength.
          Residue numbers follow the depositors. Missing atoms can hide contacts.</p>
        <p className="mt-2 max-w-3xl">The panels share a scale and rotate together. Each model is centered independently
          with the first resolved ligand residue toward the bottom. This is a visual comparison, not a structural
          alignment. A bound pose alone cannot establish potency, selectivity or clinical benefit.</p>
      </details>
    </div>
  )
}
