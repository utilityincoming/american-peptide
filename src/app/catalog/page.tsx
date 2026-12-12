import CatalogVialSymbol from '@/components/graphics/CatalogVialSymbol'
import PartnerExit from '@/components/PartnerExit'
import { toCatalogCard } from '@/lib/catalog-card'
import { referenceUrls } from '@/lib/offline-reference'
import {
  CATALOG_COUNT,
  CATALOG_FDA_APPROVED_COUNT,
  CATEGORY_COUNT,
  LISTED_PEPTIDES,
  PEPTIDES,
} from '@/lib/peptides'
import CatalogBrowser from './CatalogBrowser'

// The full catalog module (~600 KB of monographs) stays on the server: the
// browser gets one slim card per record, and the partner footer (vendor data)
// is rendered here and passed through as a slot.
const CARDS = PEPTIDES.map(toCatalogCard)
const LISTED_SLUGS = LISTED_PEPTIDES.map((p) => p.slug)
const REFERENCE_URLS = referenceUrls()
const STATS = {
  count: CATALOG_COUNT,
  categoryCount: CATEGORY_COUNT,
  fdaApprovedCount: CATALOG_FDA_APPROVED_COUNT,
}

export default function CatalogPage() {
  return (
    <>
      <CatalogVialSymbol />
      <CatalogBrowser
        peptides={CARDS}
        listedSlugs={LISTED_SLUGS}
        stats={STATS}
        referenceUrls={REFERENCE_URLS}
        partnerExit={<PartnerExit />}
      />
    </>
  )
}
