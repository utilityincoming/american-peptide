import type { Metadata } from 'next'
import Link from 'next/link'
import { breadcrumbJsonLd } from '@/lib/schema'
import { receptorTargets } from '@/lib/comparison-insights'
import { diagramSources } from '@/lib/atlas-figures'
import { incretinFor } from '@/lib/incretins'
import { entries, path } from './models'
import { readTrace } from './coordinates'
import Viewer from './Viewer'

const title = '3D incretin–receptor structures'
const description = 'Rotate and compare cryo-EM models of semaglutide, tirzepatide and retatrutide at GLP-1R, GIPR and GCGR. Inspect residues and trace each model to its PDB record.'
export const metadata: Metadata = { title, description, alternates: { canonical: path } }

export default async function Structures() {
  const models = await Promise.all(entries.map(async entry => ({
    ...entry, name: incretinFor(entry.slug)!.name, targets: receptorTargets(entry.slug).map(t => t === 'GIP-R' ? 'GIPR' : t),
    citation: diagramSources(entry.slug)[0], trace: await readTrace(entry),
  })))
  const breadcrumb = breadcrumbJsonLd([{ name: 'Research atlas', path: '/research-atlas' }, { name: title, path }])
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <Link href="/research-atlas" className="reference-link">← Research atlas</Link>
      <h1 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-muted">
        Compare two peptides at one receptor or follow the same peptide across receptors.
        Select a colored dot to inspect a peptide residue and its neighbors on the pale receptor trace.
      </p>
      <Viewer models={models} />
      <details className="mt-5 border-t border-hairline text-sm leading-relaxed">
        <summary className="cursor-pointer py-4 font-semibold">How to read these models</summary>
        <p className="max-w-3xl">Each panel uses the deposited coordinates for peptide chain P and receptor chain R.
          The trace skips gaps and omits side chains, attached lipids, other proteins and unresolved residues.
          Coverage counts modeled peptide alpha carbons against the deposited peptide chain length.
          A complete trace can still omit part of the full drug sequence.</p>
        <p className="mt-2 max-w-3xl">A dashed line connects two alpha carbons when the closest modeled non-hydrogen
          atoms of those residues are within 4 Å, including side chains. The distance label gives that minimum,
          not the length of the line. This geometric cutoff does not establish a bond or binding strength.
          Residue numbers follow the depositors. Missing atoms can hide contacts.</p>
        <p className="mt-2 max-w-3xl">The panels share a scale and rotate together. Each model is centered independently
          with the first resolved peptide residue toward the bottom. This is a visual comparison, not a structural
          alignment. A bound pose alone cannot establish potency, selectivity or clinical benefit.</p>
      </details>
    </div>
  )
}
