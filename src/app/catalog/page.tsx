import CatalogVialSymbol from '@/components/graphics/CatalogVialSymbol'
import PartnerExit from '@/components/PartnerExit'
import { approvalFilter, mechanismKey } from '@/lib/catalog-discovery'
import { getAreasForPeptide, RESEARCH_AREAS } from '@/lib/research-areas'
import { catalogEvidence } from '@/lib/catalog-evidence'
import { getCompoundRecord } from '@/lib/compound-records'
import { toCatalogCard } from '@/lib/catalog-card'
import { referenceUrls } from '@/lib/offline-reference'
import {
  CATALOG_COUNT,
  CATEGORY_COUNT,
  LISTED_PEPTIDES,
  PEPTIDES,
} from '@/lib/peptides'
import CatalogBrowser from './CatalogBrowser'

// The full catalog module (~600 KB of monographs) stays on the server: the
// browser gets one slim card per record, and the partner footer (vendor data)
// is rendered here and passed through as a slot.
const AREAS = RESEARCH_AREAS.map(({ slug, label }) => ({ slug, label }))
const CARDS = PEPTIDES.map(p => {
  const record = getCompoundRecord(p.slug)!
  return {
    ...toCatalogCard(p),
    evidence: catalogEvidence(record),
    areas: getAreasForPeptide(p).map(area => area.slug),
    mechanism: mechanismKey(p.mechanism ?? ''),
    approval: approvalFilter(record.approvalStatus),
  } as const
})
const LISTED_SLUGS = LISTED_PEPTIDES.map((p) => p.slug)
const REFERENCE_URLS = referenceUrls()
const STATS = {
  count: CATALOG_COUNT,
  categoryCount: CATEGORY_COUNT,
  fdaApprovedCount: CARDS.filter(p => p.approval === 'yes' && LISTED_SLUGS.includes(p.slug)).length,
}

export default function CatalogPage() {
  return (
    <>
      <CatalogVialSymbol />
      <CatalogBrowser
        peptides={CARDS}
        areas={AREAS}
        listedSlugs={LISTED_SLUGS}
        stats={STATS}
        referenceUrls={REFERENCE_URLS}
        partnerExit={<PartnerExit />}
      />
    </>
  )
}
