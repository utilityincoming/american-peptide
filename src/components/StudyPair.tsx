import StudyCorrection from '@/components/StudyCorrection'
import { readFileSync } from 'node:fs'
import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { join } from 'node:path'
import { mapLayout } from '@/lib/map-layout'
import { MapGraph } from './graphics/MapGraph'
import { MapLegend } from './graphics/MapLegend'
import { mapEntry } from '@/lib/map-entries'

export default function StudyPair({ slugs }: { slugs: string[] }) {
  if (slugs.length !== 2 || slugs[0] === slugs[1]) return null
  const papers = slugs.map(slug => introductions.get(slug)?.pmid ?? '')
  if (!papers.every(id => readings.has(id))) return null
  return (
    <div className="mt-5 mb-8" data-study-pair="">
      <h3 className="text-micro text-accent">Study comparison</h3>
      <p className="mt-1 mb-4 max-w-prose text-sm leading-relaxed text-ink-muted">
        Each summary follows one paper. The evidence floor covers the full monograph.
        These are separate studies. Differences in endpoints, follow-up and populations prevent a direct ranking.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-5">
        {slugs.map((slug, i) => {
          const study = readings.get(papers[i])!
          const { name, path, formula, floor } = mapEntry(slug)
          const layout = mapLayout(readFileSync(join(process.cwd(), 'public', path + '-map.svg'), 'utf8'))
          return (
            <article key={slug} className="sm:row-span-6 grid min-w-0 grid-cols-1 sm:grid-rows-subgrid overflow-hidden rounded-xl border border-hairline border-t-2 border-t-accent bg-panel text-sm leading-relaxed wrap-anywhere sm:text-base">
              <header className="px-3 py-3 sm:px-5">
                <h4 className="font-serif text-xl font-semibold leading-tight sm:text-3xl">{name}</h4>
                <p className="mt-1 text-xs text-ink-muted">Evidence floor · <strong className="capitalize">{floor ?? 'Unclassified'}</strong></p>
              </header>
              <figure className="map-palette monograph-map border-y border-hairline">
                <a href={'/catalog/' + slug + '#specification'} className="block">
                  <svg viewBox="0 0 480 280" className="mx-auto block w-full max-w-sm" role="img" aria-label={name + ' molecular connectivity'}>
                    <g transform={`translate(240 140) scale(${layout.fit / layout.unit})`}><MapGraph layout={layout} /></g>
                  </svg>
                </a>
                <MapLegend formula={formula} />
              </figure>
              <div className="px-3 pt-4 sm:px-5">
                <p className="text-xs font-semibold text-accent">{study.design}</p>
                <p className="mt-1 font-serif text-lg font-semibold leading-tight sm:text-2xl">{study.subject}</p>
                {study.details && <p className="mt-1 text-sm text-ink-muted">{study.details}</p>}
              </div>
              <p className="p-3 sm:px-5">{study.finding}</p>
              <p className="mx-2 rounded-lg bg-wash p-2 text-sm sm:mx-4 sm:p-3">
                <strong className="mb-1 block text-accent">Study limit</strong>{study.limit}
              </p>
              <footer className="p-3 text-xs text-ink-muted sm:p-5">
                <StudyCorrection pmid={papers[i]} />
                {study.citation}
                <a className="mt-2 block text-sm font-semibold text-accent hover:underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + papers[i] + '/'}>PMID {papers[i]} ↗</a>
              </footer>
            </article>
          )
        })}
      </div>
    </div>
  )
}
