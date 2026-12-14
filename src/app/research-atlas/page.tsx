import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import { homeAtlas } from '@/lib/home-atlas'
import { receptorTargets } from '@/lib/comparison-insights'
import { getPeptideBySlug } from '@/lib/peptides'
import { getAreasForPeptide, RESEARCH_AREAS } from '@/lib/research-areas'
import { AtlasFamilies } from '@/components/AtlasDiscovery'
import ReferenceHeader from '@/components/ReferenceHeader'
import { mapHref, mapSlugs } from '@/lib/map-comparison'
import { galleryPath } from '@/lib/map-gallery'
import Link from 'next/link'
import AtlasExplorer from './AtlasExplorer'

const title = 'Peptide Research Atlas'
const description = 'Explore illustrated peptides by receptor, mechanism and research area. Follow each connection to a cited study, a monograph or a side-by-side comparison.'
const path = '/research-atlas'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path, type: 'website', images: [{ url: path + '/opengraph-image', width: 1200, height: 630, alt: title }] },
}

export default function ResearchAtlas() {
  const entries = homeAtlas.map(({ slug, name, setting, mass, context, paper, mechanism, status, pmid, verified }) => ({
    slug, name, setting, mass, context, mechanism, status, pmid,
    year: paper.year, title: paper.title, verified, retrieved: paper.retrieved,
    Receptors: receptorTargets(slug),
    Mechanisms: [mechanism],
    'Research areas': getAreasForPeptide(getPeptideBySlug(slug)!).map(area => area.label),
  }))
  const areas = Object.fromEntries(RESEARCH_AREAS.map(area => [area.label, area.slug]))
  const breadcrumb = breadcrumbJsonLd([{ name: 'Research atlas', path }])
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
        <ReferenceHeader label={`${mapSlugs.size} molecular structures`} title="Research atlas" actions={
          <form action={galleryPath} method="get" role="search" aria-label="Search molecular structures"
            className="flex w-full items-center gap-2 rounded-lg border border-hairline-strong bg-panel p-1.5 focus-within:border-accent lg:w-96">
            <label className="sr-only" htmlFor="atlas-search">Name, formula or PubChem CID</label>
            <input type="search" name="q" id="atlas-search" maxLength={100} placeholder="Name, formula or CID"
              className="min-h-11 min-w-0 flex-1 bg-transparent px-2 text-base text-ink placeholder:text-ink-muted" />
            <button className="reference-button">Search</button>
          </form>
        }>
          <div className="flex flex-wrap gap-x-5 text-sm font-medium text-accent">
            <Link className="inline-flex min-h-11 items-center hover:underline" href={mapHref(['anserine', 'balenine'])}>Compare molecular maps →</Link>
            <a className="inline-flex min-h-11 items-center hover:underline" href="#connections">Explore research connections ↓</a>
          </div>
        </ReferenceHeader>
        <AtlasFamilies />
        <AtlasExplorer entries={entries} areas={areas} />
      </div>
    </>
  )
}
