import type { Metadata } from 'next'
import { SUBPAGE_TITLE_TEMPLATE } from '@/lib/page-meta'
import { CATALOG_COUNT_ROUNDED } from '@/lib/peptides'
import LegacyArrivalNotice from '@/components/LegacyArrivalNotice'

const SITE = 'https://americanpeptide.com'

const title = 'Peptide Catalog | Research Peptides, Data & Structures'
const description =
  `Explore ${CATALOG_COUNT_ROUNDED} research peptides, compare molecular structures, review clinical evidence and filter compounds by research area and regulatory status.`

export const metadata: Metadata = {
  title: { absolute: title, template: SUBPAGE_TITLE_TEMPLATE },
  description,
  alternates: { canonical: `${SITE}/catalog` },
  openGraph: {
    title,
    description,
    url: `${SITE}/catalog`,
    type: 'website',
  },
  // No twitter title/description here on purpose. This layout wraps the catalog
  // index *and* the dynamic children (/catalog/[slug], /category/[id], /compare)
  // that each set their own openGraph but not twitter. Since a twitter object
  // doesn't deep-merge, any title set here would stamp the index's title onto
  // every child's card. Left absent, each page's Twitter card falls back to its
  // own og:title (and the index to this layout's og:title above). Card type and
  // @handle come from the root layout.
}

export default function CatalogLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      {/* Visitors redirected from an old store URL learn where it went. */}
      <LegacyArrivalNotice />
      {children}
    </>
  )
}
