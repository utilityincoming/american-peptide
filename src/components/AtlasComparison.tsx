import Image from 'next/image'
import Link from 'next/link'
import { atlasPath } from '@/lib/atlas-figures'
import { homeAtlas, type HomeEntry } from '@/lib/home-atlas'
import { comparisonHref } from '@/lib/comparison-ids'
import CopyComparison from './CopyComparison'

export function illustratedPair(slugs: string[]): [HomeEntry, HomeEntry] | null {
  if (slugs.length !== 2 || slugs[0] === slugs[1]) return null
  const [first, second] = slugs.map(slug => homeAtlas.find(entry => entry.slug === slug))
  return first && second ? [first, second] : null
}

function comparisonNote(pair: [HomeEntry, HomeEntry]) {
  const [a, b] = pair
  if (pair.some(entry => entry.slug === 'semaglutide') && pair.some(entry => entry.slug === 'tirzepatide')) {
    return 'SURMOUNT-5 compared these compounds directly. The separate appetite study measured different outcomes.'
  }
  if (pair.some(entry => entry.slug === 'cjc-1295-no-dac')) {
    return 'The proposed GHRH pathway for the no-DAC form remains uncertain. The cited long-acting CJC-1295 study provides no direct evidence for the no-DAC form.'
  }
  if (a.mechanism === b.mechanism) {
    return 'The compounds share a receptor pathway. That alone cannot establish the same duration or effects.'
  }
  const ghrh = pair.find(entry => entry.mechanism === 'GHRH receptor activation')
  if (ghrh && pair.some(entry => entry.slug === 'ipamorelin')) {
    return `Both pathways stimulate growth hormone release. Ipamorelin acts through the ghrelin receptor (GHS-R1a), while ${ghrh.name} targets the GHRH receptor.`
  }
  return 'The featured studies address different research questions. They cannot establish relative effectiveness.'
}

export default function AtlasComparison({ pair, suffix = '' }: { pair: [HomeEntry, HomeEntry]; suffix?: string }) {
  const [a, b] = pair
  const difference = Number(Math.abs(a.mass - b.mass).toFixed(2))
  return (
    <section aria-labelledby="atlas-comparison" className="mb-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6">
        <h2 id="atlas-comparison" className="font-serif text-2xl font-semibold">Structure and mechanism</h2>
        <div className="flex min-w-0 flex-wrap items-center gap-x-5 text-sm font-medium text-accent">
          <Link href={'/research-atlas?compound=' + a.slug} className="inline-flex min-h-11 items-center hover:underline">Atlas</Link>
          <Link href={comparisonHref([b.slug, a.slug]) + suffix} className="inline-flex min-h-11 items-center hover:underline">Swap sides</Link>
          <CopyComparison key={a.slug} href={comparisonHref([a.slug, b.slug])} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px border-y border-hairline bg-hairline">
        {pair.map(entry => (
          <article key={entry.slug} className="group row-span-5 grid min-w-0 grid-cols-1 grid-rows-subgrid bg-panel text-sm wrap-anywhere">
            <h3 className="border-t-[3px] border-[var(--crest-wave)] bg-panel group-even:border-[var(--crest-coral)] px-2 py-3 font-serif text-base font-medium text-ink sm:px-6 sm:text-2xl">
              <Link href={`/catalog/${entry.slug}`} className="hover:underline">{entry.name}</Link>
            </h3>
            <a className="grid place-items-center bg-[#fffcf4]" href={`${atlasPath(entry.slug)}/${entry.slug}-map.svg`}>
              <Image unoptimized width={240} height={240} className="w-full max-w-60" src={`${atlasPath(entry.slug)}/${entry.slug}-thumb.svg`}
                alt={`Open molecular map for ${entry.name}`} />
            </a>
            <div className="px-3 py-4 sm:px-6">
              <p className="font-scientific text-base font-semibold tabular-nums sm:text-2xl">{entry.mass} Da</p>
              <a className="text-xs text-accent underline" href={`https://pubchem.ncbi.nlm.nih.gov/compound/${entry.cid}`}>CID {entry.cid}</a>
              {entry.slug === 'ghk-cu' && <p className="mt-1 text-xs text-ink-muted">Anion map · Neutral complex mass</p>}
            </div>
            <div className="border-t border-hairline px-3 py-4 sm:px-6">
              <p className="text-xs font-semibold text-ink-muted">{entry.status} mechanism</p>
              <Link className="mt-1 block font-medium text-accent hover:underline sm:text-lg" href={`/catalog/${entry.slug}#mechanism`}>
                {entry.mechanism}
              </Link>
            </div>
            <div className="border-t border-hairline px-3 py-4 sm:px-6">
              <p className="font-semibold">{entry.setting} · {entry.paper.year}</p>
              <p className="my-2 leading-relaxed text-ink-muted">{entry.context}</p>
              <a className="text-accent underline" href={`https://pubmed.ncbi.nlm.nih.gov/${entry.paper.pmid}/`}>PMID {entry.paper.pmid}</a>
            </div>
          </article>
        ))}
      </div>
      <div className="border-l-2 border-accent bg-wash p-4 text-sm leading-relaxed">
        <p>Catalog masses differ by <strong>{difference} Da</strong>. The maps show heavy atoms and use independent scales.</p>
        <p className="mt-1">{comparisonNote(pair)}</p>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer py-3 font-medium text-accent">View mechanism illustrations</summary>
        <div className="grid gap-4 sm:grid-cols-2">
          {pair.map(entry => {
            const folder = atlasPath(entry.slug)
            const src = `${folder}/${entry.slug}-${folder === '/graphics/gh' ? 'receptor' : 'mechanism'}.svg`
            return (
              <a key={entry.slug} href={src} className="mx-auto max-w-[420px] text-center text-sm text-accent underline">
                <Image unoptimized src={src} width={420} height={540} alt={`${entry.name} · ${entry.mechanism} · ${entry.status}`} className="mb-2 h-auto w-full" />
                Enlarge {entry.name}
              </a>
            )
          })}
        </div>
      </details>
    </section>
  )
}
