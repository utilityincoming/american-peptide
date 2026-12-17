import type { ReactNode } from 'react'
import Link from 'next/link'
import { returnHref } from '@/lib/return-trail'
import type { readings } from '@/app/catalog/[slug]/AtlanticHero'
import type { Molecule } from '@/lib/map-summary'

type Study = NonNullable<ReturnType<typeof readings.get>> & { pmid: string; correction?: ReactNode }
export type Papers = Partial<Record<string, Study>>

export default function SelectedPapers({ pair, papers, from }: { pair: Molecule[]; papers: Papers; from?: string }) {
  const count = pair.filter(m => papers[m.slug]).length
  if (!count) return null
  return (
    <section id="selected-papers" aria-labelledby="papers-title" className="mt-8 scroll-mt-32">
      <h2 id="papers-title" className="font-serif text-3xl font-semibold">Study context</h2>
      <p className="mt-2 mb-4 max-w-prose text-sm leading-relaxed text-ink-muted">
        {count === 2
          ? 'These papers describe separate studies. Differences in endpoints, follow-up and populations prevent a direct ranking.'
          : 'One monograph has a featured study. Both compounds have source records you can explore.'}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {pair.map(({ slug, name }, i) => {
          const study = papers[slug]
          return (
            <article key={slug} className="flex min-w-0 flex-col rounded-xl border border-hairline border-t-2 border-t-accent bg-panel p-4 text-sm leading-relaxed wrap-anywhere sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-xl font-semibold">
                  <span className="mr-2 font-sans text-xs text-[var(--hue-mint)]">{i ? 'B' : 'A'}</span>{name}
                </h3>
                {study && <span className="font-semibold text-accent">{study.design}</span>}
              </div>
              {study ? (
                <>
                  <h4 className="font-serif text-2xl font-semibold leading-tight">{study.subject}</h4>
                  {study.details && <p className="mt-1 text-ink-muted">{study.details}</p>}
                  <p className="my-4 sm:text-base">{study.finding}</p>
                  <p className="mb-4 rounded-lg bg-wash p-3"><strong className="mr-1 text-accent">Study limit</strong> {study.limit}</p>
                  {study.correction}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 border-t border-hairline pt-3">
                    <span className="text-xs text-ink-muted">{study.citation}</span>
                    <a className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + study.pmid + '/'}>PMID {study.pmid} ↗</a>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-ink-muted">No paper has been selected for this summary. The monograph lists the available sources.</p>
                  <Link className="mt-2 inline-flex min-h-11 items-center font-semibold text-accent hover:underline" href={returnHref('/catalog/' + slug + '#compound-sources', from ?? '')}>View {name} sources →</Link>
                </>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
