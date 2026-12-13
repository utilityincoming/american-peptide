import type { Metadata } from 'next'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'
import { breadcrumbJsonLd } from '@/lib/schema'
import { homeAtlas } from '@/lib/home-atlas'
import { receptorTargets } from '@/lib/comparison-insights'
import { getPeptideBySlug } from '@/lib/peptides'
import { getAreasForPeptide, RESEARCH_AREAS } from '@/lib/research-areas'
import AtlasExplorer from './AtlasExplorer'

const title = 'Peptide Research Atlas'
const description = 'Explore illustrated peptides by receptor, mechanism and research area. Follow each connection to a cited study, a monograph or a side-by-side comparison.'
const path = '/research-atlas'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path, type: 'website', images: [SITE_SHARE_IMAGE] },
}

export default function ResearchAtlas() {
  const entries = homeAtlas.map(({ slug, name, setting, mass, context, paper, mechanism, status, pmid }) => ({
    slug, name, setting, mass, context, mechanism, status, pmid,
    year: paper.year, title: paper.title,
    Receptors: receptorTargets(slug),
    Mechanisms: [mechanism],
    'Research areas': getAreasForPeptide(getPeptideBySlug(slug)!).map(area => area.label),
  }))
  const areas = Object.fromEntries(RESEARCH_AREAS.map(area => [area.label, area.slug]))
  const breadcrumb = breadcrumbJsonLd([{ name: 'Research atlas', path }])
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <AtlasExplorer entries={entries} areas={areas} />
    </>
  )
}
