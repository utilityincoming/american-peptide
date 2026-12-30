import type { Metadata } from 'next'
import { breadcrumbJsonLd } from '@/lib/schema'
import { homeAtlas } from '@/lib/home-atlas'
import { receptorTargets } from '@/lib/comparison-insights'
import { getPeptideBySlug } from '@/lib/peptides'
import { getAreasForPeptide, RESEARCH_AREAS } from '@/lib/research-areas'
import AtlasBrowse from './AtlasBrowse'
import styles from './AtlasBrowse.module.css'
import { masses, floorGuide } from '@/lib/catalog-discovery'
import { FloorOptions } from './AtlasHeader'
import { mapEntry } from '@/lib/map-entries'
import { mapHref, mapPath, mapSlugs } from '@/lib/map-comparison'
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
        <header className={styles.chart}>
          <div className={styles.intro}>
            <p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-[var(--hue-mint)] uppercase before:h-0.5 before:w-7 before:bg-[#fc9675]">
              {mapSlugs.size} molecular maps
            </p>
            <h1 className="mt-2 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">Research atlas</h1>
            <p className="mt-2 max-w-lg text-base leading-relaxed text-ink-muted">
              Find a peptide by name, formula or PubChem ID. Compare structures and follow the evidence to its source.
            </p>
          </div>
          <form action={galleryPath} method="get" role="search" aria-label="Search molecular structures"
            className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[1.7fr_1fr_1.25fr_1fr_auto]">
            <label className="col-span-2 lg:col-span-1">Compound
              <input type="search" name="q" id="atlas-search" maxLength={100} placeholder="Name, formula or CID"
                className="min-h-11 min-w-0 rounded-md bg-panel px-3 text-base text-ink placeholder:text-ink-muted" />
            </label>
            <label>Evidence floor
              <select name="floor" className="min-h-11 min-w-0 rounded-md bg-panel px-1 text-sm text-ink sm:px-3">
                <FloorOptions />
              </select>
            </label>
            <label>Research area
              <select name="area" className="min-h-11 min-w-0 rounded-md bg-panel px-1 text-sm text-ink sm:px-3">
                <option value="">All research areas</option>
                {RESEARCH_AREAS.map(area => <option key={area.slug} value={area.slug}>{area.label}</option>)}
              </select>
            </label>
            <label>Molecular mass
              <select name="mass" className="min-h-11 min-w-0 rounded-md bg-panel px-1 text-sm text-ink sm:px-3">
                <option value="">All masses</option>
                {masses.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <div className="flex items-center gap-2">
              <button type="submit" className="reference-button min-h-11 flex-1">Search</button>
              <button type="reset" className="min-h-11 cursor-pointer px-2 text-sm text-accent underline-offset-4 hover:underline">Reset</button>
            </div>
          </form>
          <details className="mt-2 text-sm text-ink-muted">
            <summary className="w-fit cursor-pointer py-2 font-medium text-accent">What does the evidence floor mean?</summary>
            <p className="max-w-3xl pb-3 leading-relaxed">{floorGuide}</p>
          </details>
          <nav aria-label="Atlas shortcuts" className="mt-1 flex flex-wrap gap-x-5 border-t border-hairline pt-1 text-sm font-medium text-accent">
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/workspace" prefetch={false}>Research workspace →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href={galleryPath}>Gallery →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/questions">Research questions →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/timeline" prefetch={false}>Research timeline →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/network" prefetch={false}>Research network →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research/citations">Citation explorer →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/structures/browse" prefetch={false}>Browse 3D structures →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/structures" prefetch={false}>Compare 3D structures →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/structures/timeline" prefetch={false}>Structural evidence timeline →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href={mapPath}>Compare molecular maps →</Link>
            <Link className="inline-flex min-h-11 items-center hover:underline" href={mapHref(['anserine', 'balenine'])}>Anserine vs balenine →</Link>
            <a className="inline-flex min-h-11 items-center hover:underline" href="#connections">Connections ↓</a>
          </nav>
        </header>
        <AtlasBrowse />
        <AtlasExplorer entries={entries} areas={areas} />
      </div>
    </>
  )
}
