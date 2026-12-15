import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import { homeAtlas } from '@/lib/home-atlas'
import { receptorTargets } from '@/lib/comparison-insights'
import { getPeptideBySlug } from '@/lib/peptides'
import { getAreasForPeptide, RESEARCH_AREAS } from '@/lib/research-areas'
import AtlasBrowse from './AtlasBrowse'
import { masses } from '@/lib/catalog-discovery'
import AtlasHeader, { FloorOptions } from './AtlasHeader'
import { mapEntry } from '@/lib/map-entries'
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
    floor: mapEntry(slug).floor,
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
        <AtlasHeader title="Research atlas" count={mapSlugs.size}>
          <form action={galleryPath} method="get" role="search" aria-label="Search molecular structures"
            className="grid w-full grid-cols-2 gap-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
            <label className="sr-only" htmlFor="atlas-search">Name, formula or PubChem CID</label>
            <input type="search" name="q" id="atlas-search" maxLength={100} placeholder="Name, formula or CID"
              className="col-span-2 min-h-11 min-w-0 rounded-md bg-panel px-3 text-base lg:col-span-1 text-ink placeholder:text-ink-muted" />
            <select aria-label="Evidence floor" name="floor" className="min-h-11 min-w-0 rounded-md bg-panel px-1 text-sm text-ink sm:px-3">
              <FloorOptions />
            </select>
            <select aria-label="Research area" name="area" className="min-h-11 min-w-0 rounded-md bg-panel px-1 text-sm text-ink sm:px-3">
              <option value="">All research areas</option>
              {RESEARCH_AREAS.map(area => <option key={area.slug} value={area.slug}>{area.label}</option>)}
            </select>
            <select aria-label="Molecular mass" name="mass" className="min-h-11 min-w-0 rounded-md bg-panel px-1 text-sm text-ink sm:px-3">
              <option value="">All masses</option>
              {masses.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <button className="reference-button">Search</button>
          </form>
          <div className="flex flex-wrap gap-x-4 text-sm font-medium text-accent">
            <Link className="inline-flex min-h-11 items-center hover:underline" href={galleryPath}>Gallery →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/questions">Research questions →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research/citations">Citation explorer →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href={mapHref(['anserine', 'balenine'])}>Compare maps →</Link>
            <a className="inline-flex min-h-11 items-center hover:underline" href="#connections">Connections ↓</a>
          </div>
        </AtlasHeader>
        <AtlasBrowse />
        <AtlasExplorer entries={entries} areas={areas} />
      </div>
    </>
  )
}
