import Link from 'next/link'
import LastUpdated from '@/components/LastUpdated'
import {
  NO_TRIALS_TEXT,
  TRIAL_SNAPSHOT_NOTE,
  type CompoundView,
} from '@/lib/compound-presenter'

// The above-fold reference dossier for a compound monograph. It renders a
// CompoundView and nothing else: it never reads catalog data, so the HTML
// cannot drift from the .md twin or the JSON-LD built from the same view.

export interface CompareRow {
  slug: string
  name: string
  formula: string
  weight: string
  approval: string
  href: string
}

export default function CompoundDossier({ view, compare, embedded = false }: {
  view: CompoundView
  compare: CompareRow[]
  /** Inside a page's reading column: no full-width band, and a section-sized heading. */
  embedded?: boolean
}) {
  const fnId = (n: number) => `${view.slug}-fn-${n}`
  const Ref = ({ n }: { n?: number }) =>
    n ? (
      <sup className="ml-0.5">
        <a href={`#${fnId(n)}`} id={`${fnId(n)}-ref`} className="inline-flex min-h-6 min-w-6 items-center justify-center text-accent underline underline-offset-2" aria-label={`Footnote ${n}`}>
          {n}
        </a>
      </sup>
    ) : null

  return (
    <section id="compound-sources" aria-labelledby="dossier-heading" className={embedded ? 'scroll-mt-32' : 'border-b border-hairline px-4 py-8 md:px-6'}>
      <div className={embedded ? '' : 'mx-auto max-w-5xl'}>
        <div className={embedded ? 'mb-4 flex flex-wrap items-baseline justify-between gap-2 pb-2' : 'mb-3 flex flex-wrap items-baseline justify-between gap-2'}>
          <h2 id="dossier-heading" className="text-h2">
            Specification
          </h2>
          <LastUpdated date={view.lastVerified} label="Last verified" className="text-small text-ink-muted" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-small">
            <caption className="sr-only">{view.name} identifiers and regulatory status, with sources</caption>
            <thead>
              <tr className="border-b border-hairline text-small uppercase tracking-wider text-ink-faint">
                <th scope="col" className="py-2 pr-4 font-medium">Field</th>
                <th scope="col" className="py-2 pr-4 font-medium">Value</th>
                <th scope="col" className="py-2 font-medium">Source</th>
              </tr>
            </thead>
            <tbody>
              {view.spec.map((r) => (
                <tr key={r.key} id={r.key === 'sequence' ? 'sequence' : undefined} className="border-b border-hairline align-top">
                  <th scope="row" className="py-2 pr-4 font-medium text-ink-muted">{r.label}</th>
                  <td className={`py-2 pr-4 ${r.unavailable ? 'italic text-ink-muted' : 'text-ink'} ${r.mono ? 'break-all font-mono' : ''}`}>
                    {r.href ? (
                      <a href={r.href} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2" rel="noopener">{r.display}</a>
                    ) : (
                      r.display
                    )}
                    <Ref n={r.footnote} />
                  </td>
                  <td className="py-2 text-small text-ink-muted">
                    {r.source?.href ? (
                      <a href={r.source.href} className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-accent" rel="noopener">{r.source.label}</a>
                    ) : (
                      r.source?.label ?? ''
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {view.trials && (
          <div className="mt-8">
            <h3 className="mb-1 text-h3 font-semibold text-ink">Registered trials</h3>
            <p className="mb-3 text-small text-ink-muted">
              {TRIAL_SNAPSHOT_NOTE} Snapshot retrieved{' '}
              <time dateTime={view.trials.retrieved}>{view.trials.retrieved}</time>: {view.trials.listed} of{' '}
              {view.trials.matched} matching {view.trials.matched === 1 ? 'study' : 'studies'} shown.
            </p>
            {view.trials.groups.length === 0 ? (
              <p className="text-small text-ink">{NO_TRIALS_TEXT}.</p>
            ) : (
              view.trials.groups.map((g) => (
                <div key={g.phase} className="mb-4">
                  <h4 className="mb-1 text-small font-semibold text-ink-muted">{g.label}</h4>
                  <ul className="space-y-1 text-small">
                    {g.trials.map((t) => (
                      <li key={t.nctId}>
                        <a href={t.href} className="font-mono text-accent underline underline-offset-2" rel="noopener">{t.nctId}</a>{' '}
                        <span className="text-ink">{t.title}</span>{' '}
                        <span className="text-small text-ink-muted">({[t.detail, t.phases, t.status, t.conditions].filter(Boolean).join(' · ')})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        )}

        {view.literature && (
          <div className="mt-8">
            <h3 className="mb-1 text-h3 font-semibold text-ink">Literature</h3>
            <p className="mb-3 text-small text-ink-muted">
              PubMed, {view.literature.selected ? 'selected records' : 'Best Match order'}, retrieved <time dateTime={view.literature.retrieved}>{view.literature.retrieved}</time>:{' '}
              {view.literature.items.length} of {view.literature.total} results. Listed at compound level; not yet
              attached to specific claims, so no validation tier is shown.
            </p>
            <details>
              <summary className="cursor-pointer py-3 text-small text-accent">Show {view.literature.items.length} PubMed records</summary>
              <ul className="mt-2 space-y-1 text-small">
                {view.literature.items.map((a) => (
                  <li key={a.pmid}>
                    <a href={a.href} className="font-mono text-accent underline underline-offset-2" rel="noopener">PMID {a.pmid}</a>{' '}
                    {a.label && <strong className="text-ink">{a.label} · </strong>}
                    <span className="text-ink">{a.title}</span>{' '}
                    <span className="text-small text-ink-muted">({a.journal}, {a.year})</span>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        )}

        {compare.length > 0 && (
          <div className="mt-8">
            <h3 className="mb-2 text-h3 font-semibold text-ink">Compare with</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-small">
                <caption className="sr-only">Compounds to compare with {view.name}</caption>
                <thead>
                  <tr className="border-b border-hairline text-small uppercase tracking-wider text-ink-faint">
                    <th scope="col" className="py-2 pr-4 font-medium">Compound</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Formula</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Molecular weight</th>
                    <th scope="col" className="py-2 pr-4 font-medium">FDA approval</th>
                    <th scope="col" className="relative py-2 font-medium"><span className="sr-only">Comparison link</span></th>
                  </tr>
                </thead>
                <tbody>
                  {compare.map((c) => (
                    <tr key={c.slug} className="border-b border-hairline">
                      <th scope="row" className="py-2 pr-4 font-medium">
                        <Link href={`/catalog/${c.slug}`} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2">{c.name}</Link>
                      </th>
                      <td className="break-all py-2 pr-4 font-mono text-ink">{c.formula}</td>
                      <td className="py-2 pr-4 text-ink">{c.weight}</td>
                      <td className="py-2 pr-4 text-ink">{c.approval}</td>
                      <td className="py-2">
                        <Link href={c.href} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2">
                          Compare {view.name} with {c.name}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view.footnotes.length > 0 && (
          <ol className="mt-6 space-y-1 border-t border-hairline pt-3 text-small text-ink-muted" aria-label="Footnotes">
            {view.footnotes.map((f) => (
              <li key={f.n} id={fnId(f.n)}>
                <span className="font-mono">{f.n}.</span> {f.text}{' '}
                <a href={`#${fnId(f.n)}-ref`} className="underline underline-offset-2" aria-label={`Back to reference ${f.n}`}>↩</a>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}
