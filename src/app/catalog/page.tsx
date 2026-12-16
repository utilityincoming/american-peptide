import CatalogVialSymbol from '@/components/graphics/CatalogVialSymbol'
import PartnerExit from '@/components/PartnerExit'
import { discoveryRecord } from '@/lib/discovery-record'
import { RESEARCH_AREAS } from '@/lib/research-areas'
import { toCatalogCard } from '@/lib/catalog-card'
import { referenceUrls } from '@/lib/offline-reference'
import {
  CATALOG_COUNT,
  CATEGORY_COUNT,
  LISTED_PEPTIDES,
  PEPTIDES,
} from '@/lib/peptides'
import { mapSlugs } from '@/lib/map-comparison'
import { introductions, readings } from './[slug]/AtlanticHero'
import { studyDesign, studyKinds, studyLabels, type StudyKind } from '@/lib/map-studies'
import DirectoryArt from '@/components/DirectoryArt'
import CatalogBrowser from './CatalogBrowser'

// The full catalog module (~600 KB of monographs) stays on the server: the
// browser gets one slim card per record, and the partner footer (vendor data)
// is rendered here and passed through as a slot.
const AREAS = RESEARCH_AREAS.map(({ slug, label }) => ({ slug, label }))
export const revalidate = 86400

const LISTED_SLUGS = LISTED_PEPTIDES.map((p) => p.slug)
const REFERENCE_URLS = referenceUrls()

export default function CatalogPage() {
  const cards = PEPTIDES.map(p => {
    const pmid = introductions.get(p.slug)?.pmid
    const reading = pmid && readings.get(pmid)
    const paper = pmid && reading ? {
      pmid, design: studyDesign(pmid, reading.design), kinds: studyKinds(pmid),
    } : null
    return { ...toCatalogCard(p), ...discoveryRecord(p), paper }
  })
  const stats = {
    count: CATALOG_COUNT,
    structures: mapSlugs.size,
    categoryCount: CATEGORY_COUNT,
    fdaApprovedCount: cards.filter(p => p.approval === 'yes' && LISTED_SLUGS.includes(p.slug)).length,
  }
  return (
    <>
      <CatalogVialSymbol />
      <CatalogBrowser
        peptides={cards}
        studyOptions={Object.entries(studyLabels) as [StudyKind, string][]}
        areas={AREAS}
        listedSlugs={LISTED_SLUGS}
        stats={stats}
        artwork={<DirectoryArt variant="catalog" />}
        referenceUrls={REFERENCE_URLS}
        partnerExit={<PartnerExit />}
      />
    </>
  )
}
