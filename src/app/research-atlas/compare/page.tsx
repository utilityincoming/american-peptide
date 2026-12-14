import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import { mapPath, mapSlugs } from '@/lib/map-comparison'
import { atlasPath, hasAtlasFigures } from '@/lib/atlas-figures'
import { getCompoundRecord } from '@/lib/compound-records'
import { evidenceSnapshot } from '@/lib/evidence-snapshot'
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
  const entries = [...mapSlugs].map(slug => {
    const record = getCompoundRecord(slug)!
    const { name, pubchemCid, molecularFormula, molecularWeight } = record
    if (!('value' in pubchemCid && 'value' in molecularFormula && 'value' in molecularWeight)) throw new Error(slug)
    const dir = hasAtlasFigures(slug) ? atlasPath(slug) : '/graphics/atlas'
    return {
      name, slug, path: dir + '/' + slug, mass: molecularWeight.value, formula: molecularFormula.value,
      cid: pubchemCid.value, evidence: evidenceSnapshot(record),
    }
  }).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <PairExplorer entries={entries} />
    </>
  )
}
