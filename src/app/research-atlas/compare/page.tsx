import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import { mapPath } from '@/lib/map-comparison'
import { mapEntries } from '@/lib/map-entries'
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
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Research atlas', path: '/research-atlas' },
    { name: title, path: mapPath },
  ])
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <PairExplorer entries={mapEntries()} />
    </>
  )
}
