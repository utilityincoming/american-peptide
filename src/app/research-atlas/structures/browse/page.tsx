import ResearchNav from '../../workspace/ResearchNav'
import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import AtlasTrail from '../../AtlasTrail'
import { readTrace } from '../coordinates'
import { browsePath, entries, path } from '../models'
import StructureBrowser from './StructureBrowser'

const title = 'Browse 3D structures'
const description = 'Search hormone–receptor complexes by ligand, receptor, PDB ID or PMID. Filter by method, resolution and release year, then compare two structures in 3D.'

export const metadata: Metadata = {
  title, description, alternates: { canonical: browsePath },
  openGraph: { title, description, url: browsePath, type: 'website' },
}

export default async function Page() {
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Research atlas', path: '/research-atlas' },
    { name: '3D structures', path }, { name: title, path: browsePath },
  ])
  const previews = await Promise.all(entries.map(async entry => {
    const trace = await readTrace(entry)
    const backbone = trace && { peptide: trace.peptide, receptor: trace.receptor, receptorSplit: trace.receptorSplit }
    return { pdb: entry.pdb, backbone }
  }))

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-8 sm:py-9">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <AtlasTrail items={[{ name: '3D structures', href: path }, { name: title }]} />
      <h1 className="mt-2 font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-muted">
        Rotate a hormone–receptor complex or select two for a side-by-side view.
        Each preview fits its own frame. The comparison viewer shows both structures at the same scale.
      </p>
      <ResearchNav current="browse" />
      <StructureBrowser previews={previews} />
      <p className="mt-6 max-w-3xl border-t border-hairline pt-4 text-sm leading-relaxed text-ink-muted">
        These previews trace modeled backbone positions. Gaps mark breaks in the coordinates.
        Resolution is the reported value for each experiment. It cannot tell you how strongly a ligand binds.
      </p>
    </div>
  )
}
