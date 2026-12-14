import Image from 'next/image'
import Link from 'next/link'
import { Maximize2 } from 'lucide-react'
import { atoms } from '@/lib/map-summary'
import { mapEntry } from '@/lib/map-entries'
import { mapHref } from '@/lib/map-comparison'
import { collections, relatedMaps } from '@/lib/map-guides'
import { galleryHref } from '@/lib/map-gallery'
import FigureDownloads from './FigureDownloads'
import MapZoom from './MapZoom'

function collectionHref(slug: string, collection: string) {
  return galleryHref({ collection, area: '', ids: [slug], q: '', floor: '', mass: '', sort: '' })
}

export function MonographMap({ slug, captionId }: { slug: string; captionId?: string }) {
  const { name, path, formula, mass, cid } = mapEntry(slug)
  const elements = new Set(formula.match(/[A-Z][a-z]?/g))
  return (
    <figure aria-describedby={captionId} className="mb-4" aria-label={name + ' molecular map'}>
      <FigureDownloads portrait name={slug + '-map'} label="molecular map" assetUrl={path + '-map.svg'}>
        <div className="overflow-hidden rounded-md border border-hairline">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 bg-panel px-3 py-2">
            <span className="text-micro text-ink-muted">Molecular map</span>
            <a href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + cid} className="text-sm font-medium text-accent tabular-nums hover:underline">PubChem CID {cid} ↗</a>
          </div>
          <MapZoom entry={{ slug, name, path, formula, mass, cid }}>
            <span className="relative mx-auto block aspect-[420/280] w-full max-w-[420px] overflow-hidden">
              <Image unoptimized loading="eager" src={path + '-map.svg'} width={420} height={540}
                className="absolute -top-[35.714%] w-full" alt={name + ' · Heavy atom connectivity from PubChem.'} />
            </span>
            <span className="flex items-center justify-end gap-1 px-3 pb-2 text-sm font-semibold print:hidden">
              <Maximize2 size={14} /> Enlarge
            </span>
          </MapZoom>
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 border-t border-[#cad8d9] bg-[#f4f2e9] px-3 py-3 text-sm text-[#102e4b]">
            {atoms.filter(([symbol]) => elements.has(symbol)).map(([symbol, label, color]) => (
              <span key={symbol} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: color }} />{label}</span>
            ))}
          </div>
        </div>
      </FigureDownloads>
      {!captionId && <figcaption className="text-sm leading-relaxed text-ink-muted"><MapNotes slug={slug} /></figcaption>}
    </figure>
  )
}

export function MapNotes({ slug, inline }: { slug: string; inline?: boolean }) {
  const copper = 'Dashed lines mark copper–nitrogen contacts. PubChem depicts an anion. The formula and mass describe the neutral copper complex. Coordination geometry is omitted.'
  return (
    <>
      {slug === 'ghk-cu' && (inline ? copper + ' ' :
        <span className="reference-panel mb-2 block">
          <span className="reference-label mb-1 block">Reading the map</span>
          {copper}
        </span>
      )}
      {(slug === 'anserine' || slug === 'balenine') && 'CH₃ marks the methyl group attached to the histidine ring. '}
      Connectivity only. Hydrogen atoms, bond order and stereochemistry are omitted.
    </>
  )
}

export function MapCollections({ slug }: { slug: string }) {
  const groups = collections.filter(group => group.members.includes(slug))
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {groups.map(({ key, label }) => (
        <Link key={key} className="reference-link text-left" href={collectionHref(slug, key)}>Gallery · {label} ↗</Link>
      ))}
      {groups.filter(group => ['incretins', 'amylin', 'vasopressin', 'somatostatin', 'gnrh'].includes(group.key)).map(group => (
        <Link key={group.key} className="reference-link" href={'/research-atlas/collections/' + group.key}>Guide · {group.label} →</Link>
      ))}
      <a className="reference-link" href="#related-structures">Related structures ↓</a>
    </div>
  )
}

export function RelatedStructures({ slug }: { slug: string }) {
  const related = relatedMaps(slug)
  return (
    <div id="related-structures" className="mt-4 scroll-mt-24 border-t border-hairline pt-4">
      <p className="text-micro text-ink-muted">Related structures</p>
      <p className="mt-1 text-sm text-ink-muted">Shared collections explain each pairing. Similar structures can have different biological effects.</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {related.map(({ id, label }) => {
          const entry = mapEntry(id)
          return (
            <div key={id} className="flex items-center gap-3 rounded-md border border-hairline bg-panel p-2 hover:border-accent">
              <Image unoptimized src={entry.path + '-thumb.svg'} width={56} height={56} alt="" className="shrink-0 rounded-sm" />
              <div className="min-w-0 wrap-anywhere">
                <Link className="font-semibold hover:underline" href={'/catalog/' + id}>{entry.name}</Link>
                <p className="text-xs text-ink-muted">{label}</p>
                <Link href={mapHref([slug, id])} className="inline-flex min-h-8 items-center text-sm font-medium text-accent hover:underline">
                  Compare maps<span className="sr-only"> with {entry.name}</span> →
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
