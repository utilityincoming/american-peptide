import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import LocalImage from '@/components/LocalImage'
import Link from 'next/link'
import { Maximize2 } from 'lucide-react'
import { mapLayout } from '@/lib/map-layout'
import { MapLegend } from './MapLegend'
import { atoms } from '@/lib/map-summary'
import { mapEntry, pendingMapEntry } from '@/lib/map-entries'
import { mapHref } from '@/lib/map-comparison'
import { collections, relatedMaps } from '@/lib/map-guides'
import { galleryHref, galleryView } from '@/lib/map-gallery'
import FigureDownloads from './FigureDownloads'
import MapZoom, { MapGraph } from './MapZoom'

function collectionHref(slug: string, collection: string) {
  return galleryHref({ ...galleryView(''), collection, ids: [slug] })
}

export function MonographMap({ slug, captionId, interactive, caption }: { slug: string; captionId?: string; interactive?: boolean; caption?: string }) {
  const entry = pendingMapEntry(slug) ?? mapEntry(slug)
  const { name, path, formula, mass, cid } = entry
  const pending = entry.cid === null ? entry : undefined
  const layout = mapLayout(readFileSync(join(process.cwd(), 'public', path + '-map.svg'), 'utf8'))
  const elements = interactive ? atoms.map(([symbol, label]) => ({
    symbol, label, count: layout.points.filter(point => point.symbol === symbol).length,
  })).filter(element => element.count) : undefined
  return (
    <figure aria-describedby={captionId} className="mb-4" aria-label={name + ' molecular map'}>
      <FigureDownloads portrait name={slug + '-map'} label="molecular map" assetUrl={path + '-map.svg'}>
        <div className="map-palette monograph-map overflow-hidden rounded-md border border-hairline">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 bg-panel px-3 py-2 sm:px-4 sm:py-3">
            <span className="text-micro text-ink-muted">{caption && <b className="journal-index">Fig. 1</b>} Molecular map</span>
            {pending
              ? <a href={'https://pubchem.ncbi.nlm.nih.gov/substance/' + pending.substance} className="inline-flex min-h-11 items-center text-sm font-medium text-accent tabular-nums hover:underline">CID pending · SID {pending.substance} ↗</a>
              : <a href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + cid} className="inline-flex min-h-11 items-center text-sm font-medium text-accent tabular-nums hover:underline">PubChem CID {cid} ↗</a>}
          </div>
          <MapZoom entry={pending ?? { slug, name, path, formula, mass, cid: cid! }} elements={elements}>
            <svg className="block w-full" viewBox="0 0 480 280" role="img"
              aria-label={name + ' heavy atom connectivity from ' + (pending ? pending.drawnFrom : 'PubChem')}>
              <g transform={`translate(240 140) scale(${layout.fit / layout.unit})`}>
                <MapGraph layout={layout} interactive={interactive} />
              </g>
            </svg>
            <span className="flex items-center gap-1.5 px-3 pb-2 text-sm font-semibold sm:px-4 sm:pb-3 print:hidden">
              <span className="mr-auto text-[.8125rem] font-medium">{layout.points.length} heavy atoms</span>{' '}
              <Maximize2 size={14} /> Enlarge<span className="sr-only"> {name} map</span>
            </span>
          </MapZoom>
          {!interactive && <MapLegend formula={formula} />}
        </div>
      </FigureDownloads>
      {caption && (
        <figcaption id={captionId} className="journal-caption">
          <strong>{caption}.</strong> <MapNotes slug={slug} inline />
          {pending && <> Drawn from <a className="underline" href={pending.drawnFromHref}>{pending.drawnFrom}</a>. PubChem holds an FDA-deposited substance record and no compound record, so the Chemistry verified badge is withheld until a CID exists.</>}
        </figcaption>
      )}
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
              <LocalImage src={entry.path + '-thumb.svg'} width={56} height={56} alt="" className="shrink-0 rounded-sm" />
              <div className="min-w-0 wrap-anywhere">
                <Link className="inline-flex min-h-11 items-center font-semibold hover:underline" href={'/catalog/' + id}>{entry.name}</Link>
                <p className="text-xs text-ink-muted">{label}</p>
                <Link href={mapHref([slug, id])} className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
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
