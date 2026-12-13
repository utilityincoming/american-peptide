import type { Metadata } from 'next'
import { ToolHeader } from '@/components/ReferenceHeader'
import { Suspense } from 'react'
import LabTools from '@/components/lab-tools/LabTools'
import { breadcrumbJsonLd, webApplicationJsonLd } from '@/lib/schema'
import RelatedCatalog from '@/components/RelatedCatalog'
import { toCoaPeptide } from '@/lib/coa-core'
import { PEPTIDES } from '@/lib/peptides'
import { RESEARCH_AREAS } from '@/lib/research-areas'

// Slim records for COA grading in the browser; full monographs stay server-side.
const COA_CATALOG = PEPTIDES.map(toCoaPeptide)
const AREAS = RESEARCH_AREAS.map(({ slug, label }) => ({ slug, label }))

const SITE = 'https://americanpeptide.com'

export const metadata: Metadata = {
  title: 'Lab Tools — COA Review and Catalog Feed',
  description:
    'Research tools for reading certificates of analysis, querying the open catalog with a free API key, and previewing a submission against the published 100-point sourcing standard. Not a store and not medical advice.',
  alternates: { canonical: `${SITE}/tools/lab` },
}

export default function LabToolsPage() {
  const breadcrumbLd = breadcrumbJsonLd([
    { name: 'Lab tools', path: '/tools/lab' },
  ])
  const jsonLd = webApplicationJsonLd({
    name: 'Lab tools',
    description: 'Batch COA review, catalog feed, and sourcing intake for peptide research.',
    path: '/tools/lab',
  })
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8">
        <ToolHeader title="Lab tools">
          Read a COA, query the catalog, preview a sourcing submission.
        </ToolHeader>
      </div>
      <Suspense fallback={<p className="px-8 py-16 text-sm text-ink-subtle">Loading lab tools…</p>}>
        <LabTools coaCatalog={COA_CATALOG} areas={AREAS} />
      </Suspense>
      <RelatedCatalog slugs={['bpc-157', 'tb-500', 'semaglutide', 'ghk-cu']} heading="Use with these peptides" />
    </>
  )
}
