import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import Link from 'next/link'
import { ArrowRight, BookOpen, Compass, Network } from 'lucide-react'
import { MapGraph } from '@/components/graphics/MapGraph'
import { floorFilters, floorGuide } from '@/lib/catalog-discovery'
import { mapEntries } from '@/lib/map-entries'
import { galleryMatches, galleryPath, galleryView } from '@/lib/map-gallery'
import { collections } from '@/lib/map-guides'
import { mapLayout } from '@/lib/map-layout'
import { getPeptideBySlug } from '@/lib/peptides'
import { getAreasForPeptide, RESEARCH_AREAS } from '@/lib/research-areas'
import styles from './AtlasBrowse.module.css'

const areas = ['weight-loss', 'wound-healing', 'cognition-neuroprotection', 'longevity-aging']
const families = ['histidine', 'angiotensins', 'gnrh-antagonists', 'neuropeptides']

const modes = [
  {
    id: 'Area', label: 'Research area', icon: Compass,
    groups: areas.map(slug => [RESEARCH_AREAS.find(area => area.slug === slug)!.label, 'area=' + slug]),
  },
  {
    id: 'Family', label: 'Molecular family', icon: Network,
    groups: families.map(key => [collections.find(group => group.key === key)!.label, 'collection=' + key]),
  },
  {
    id: 'Evidence', label: 'Evidence floor', icon: BookOpen,
    groups: floorFilters.map(([key, label]) => [label, 'floor=' + key]),
  },
]

export default function AtlasBrowse() {
  const entries = mapEntries().map(entry => ({
    ...entry, areas: getAreasForPeptide(getPeptideBySlug(entry.slug)!).map(area => area.slug),
  }))
  return (
    <section aria-labelledby="families-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="families-title" className="font-serif text-3xl font-medium tracking-tight">Explore the atlas</h2>
        <div className="flex gap-4 text-sm font-semibold text-accent">
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/collections">All {collections.length} collections</Link>
          <Link className="inline-flex min-h-11 items-center gap-1 hover:underline" href={galleryPath}>All {entries.length} structures <ArrowRight size={15} aria-hidden /></Link>
        </div>
      </div>
      <fieldset className={styles.browse}>
        <legend className="sr-only">Browse molecular maps by</legend>
        {modes.map(({ id }, i) => (
          <input key={id} className="sr-only" type="radio" name="browse" value={id} id={'browse-' + id} defaultChecked={i === 0} />
        ))}
        {modes.map(({ id, label, icon: Icon }) => (
          <label key={id} htmlFor={'browse-' + id}>
            <Icon size={17} aria-hidden />{label}
          </label>
        ))}
        {modes.map(({ id, groups }) => (
          <div key={id} className={styles.results}>
            {id === 'Evidence' && (
              <p className="col-span-full text-sm text-ink-muted">
                {floorGuide}
              </p>
            )}
            {groups.map(([label, query]) => {
              const matches = galleryMatches(entries, galleryView(query, RESEARCH_AREAS))
              if (!matches.length) return null
              // Prefer smaller structures that remain legible at thumbnail size.
              const sample = matches.find(entry => entry.mass < 1200) ?? matches.reduce((a, b) => a.mass < b.mass ? a : b)
              const layout = mapLayout(readFileSync(join(process.cwd(), 'public', sample.path + '-map.svg'), 'utf8'))
              return (
                <Link key={query} data-atlas-route={query} href={galleryPath + '?' + query} prefetch={false}
                  className="map-palette group flex min-w-0 flex-col overflow-hidden rounded-xl border border-hairline bg-panel hover:border-accent">
                  <div className={styles.map}>
                    <svg aria-hidden="true" viewBox="0 0 480 280" className="mx-auto block w-full max-w-xs">
                      <g transform={`translate(240 140) scale(${layout.fit / layout.unit})`}><MapGraph layout={layout} /></g>
                    </svg>
                    <div className="px-1 text-center text-xs font-medium text-ink-muted">{sample.name} · {Math.round(sample.mass).toLocaleString('en-US')} Da</div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3 p-3 sm:p-5">
                    <h3 className="font-serif text-lg font-semibold leading-tight tracking-tight wrap-anywhere group-hover:text-accent sm:text-xl">{label}</h3>
                    <div className="flex items-center justify-between text-sm font-medium text-accent">
                      {matches.length} {matches.length === 1 ? 'structure' : 'structures'} <ArrowRight size={16} aria-hidden />
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        ))}
      </fieldset>
    </section>
  )
}
