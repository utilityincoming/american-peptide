import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import { mapPath } from '@/lib/map-comparison'
import { mapEntries } from '@/lib/map-entries'
import { RESEARCH_AREAS } from '@/lib/research-areas'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import StudyCorrection from '@/components/StudyCorrection'
import { studyDesign } from '@/lib/map-studies'
import type { Papers } from './SelectedPapers'
import PairExplorer from './PairExplorer'

const title = 'Compare peptide molecular maps'
const description = 'Compare two PubChem structures, molecular masses and study records. Filter the structure library by registered phase and download individual SVG maps.'

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: mapPath },
  openGraph: {
    title, description, url: mapPath, type: 'website',
    images: [{ url: mapPath + '/opengraph-image', width: 1200, height: 630, alt: title }],
  },
}

export default function Page() {
  const entries = mapEntries()
  const papers: Papers = {}
  for (const { slug } of entries) {
    const pmid = introductions.get(slug)?.pmid
    const study = pmid && readings.get(pmid)
    if (pmid && study) {
      papers[slug] = {
        pmid, ...study, design: studyDesign(pmid, study.design),
        // Keep the correction index on the server when the reader switches maps.
        correction: <StudyCorrection pmid={pmid} />,
      }
    }
  }
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Research atlas', path: '/research-atlas' },
    { name: title, path: mapPath },
  ])
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <PairExplorer entries={entries} papers={papers} areas={RESEARCH_AREAS.map(({ slug }) => ({ slug }))} />
    </>
  )
}
