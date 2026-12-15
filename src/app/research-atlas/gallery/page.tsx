import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import { galleryPath } from '@/lib/map-gallery'
import { mapSlugs } from '@/lib/map-comparison'
import { mapEntries } from '@/lib/map-entries'
import { getPeptideBySlug } from '@/lib/peptides'
import { getAreasForPeptide, RESEARCH_AREAS } from '@/lib/research-areas'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { studyKinds } from '@/lib/map-studies'
import Gallery from './Gallery'

const title = 'Molecular gallery'
const description = `Explore ${mapSlugs.size} peptide molecular maps by name, formula, PubChem CID or mass. Enlarge structures, download SVGs and compare two compounds side by side.`

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: galleryPath },
  openGraph: {
    title, description, url: galleryPath, type: 'website',
    images: [{ url: galleryPath + '/opengraph-image', width: 1200, height: 630, alt: title }],
  },
}

export default function Page() {
  const entries = mapEntries().map(m => {
    const pmid = introductions.get(m.slug)?.pmid
    const study = pmid && readings.get(pmid)
    return {
      ...m, kinds: studyKinds(pmid),
      paper: pmid && study ? { pmid, subject: study.subject, details: study.details, limit: study.limit } : null,
      areas: getAreasForPeptide(getPeptideBySlug(m.slug)!).map(area => area.slug),
    }
  })
  const areas = RESEARCH_AREAS.map(({ slug, label }) => ({ slug, label }))
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Research atlas', path: '/research-atlas' },
    { name: title, path: galleryPath },
  ])
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <Gallery entries={entries} areas={areas} />
    </>
  )
}
