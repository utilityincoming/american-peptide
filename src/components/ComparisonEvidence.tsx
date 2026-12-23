import StudyPair from './StudyPair'
import { hasAtlasFigures } from '@/lib/atlas-figures'
import { AtlasProfile } from './graphics/AtlasFigures'
import Link from 'next/link'
import { comparisonInsights } from '@/lib/comparison-insights'
import { presentCompound } from '@/lib/compound-presenter'
import EvidenceLine from './EvidenceLine'

export default function ComparisonEvidence({ slugs }: { slugs: string[] }) {
  const { entries, shared, phases, gaps } = comparisonInsights(slugs)
  const columns = slugs.length === 4 ? 'lg:grid-cols-4' : slugs.length === 3 ? 'md:grid-cols-3' : ''
  return (
    <section aria-labelledby="comparison-evidence">
      <h2 id="comparison-evidence" className="scroll-mt-24 font-serif text-2xl font-semibold text-ink">Evidence and US regulatory status</h2>
      <StudyPair slugs={slugs} />
      <p className="mt-2 mb-4 max-w-prose text-sm leading-relaxed text-ink-muted">
        The highest listed phase and counts come from saved ClinicalTrials.gov and PubMed records.
        Registration does not establish efficacy. FDA approval applies to specific products and uses.
      </p>
      <dl className="reference-panel mb-4 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="mb-1 font-semibold text-ink">Shared receptor targets</dt>
          <dd className="text-ink-muted">{shared.length
            ? shared.join(', ') + ' across all selections. A shared target does not establish similar outcomes.'
            : 'The atlas does not document a common established target across these selections.'}</dd>
        </div>
        <div>
          <dt className="mb-1 font-semibold text-ink">Highest registered phase</dt>
          {phases.map(line => <dd key={line} className="text-ink-muted">{line}</dd>)}
        </div>
        {gaps.length > 0 && (
          <div className="sm:col-span-2">
            <dt className="mb-1 font-semibold text-ink">Gaps in saved records</dt>
            {gaps.map(line => <dd key={line} className="text-ink-muted">{line}</dd>)}
          </div>
        )}
      </dl>
      <div className={`grid sm:grid-cols-2 gap-px border-t-2 border-ink bg-hairline pb-px ${columns}`}>
        {entries.map(({ record, evidence, targets }) => {
          const { slug } = record
          const { spec } = presentCompound(record)
          return (
            <div key={slug} className="sm:row-span-4 grid min-w-0 grid-cols-1 sm:grid-rows-subgrid bg-panel text-sm wrap-anywhere">
              <h3 className="bg-wash p-3 font-serif text-lg font-semibold text-ink sm:px-5 sm:text-xl">{record.name}</h3>
              <div className="p-3 sm:px-5">
                <EvidenceLine record={evidence} />
                {hasAtlasFigures(slug) && <Link className="inline-flex min-h-11 items-center font-medium text-accent hover:underline" href={'/research-atlas?compound=' + slug}>View in atlas<span className="sr-only"> · {record.name}</span></Link>}
                {targets.length > 0 && <p className="mt-2 text-xs font-medium text-ink">{targets.join(' · ')}</p>}
                {hasAtlasFigures(slug) && <AtlasProfile record={record} compact />}
              </div>
              <dl className="space-y-3 border-t border-hairline p-3 sm:px-5">
                {spec.filter(row => row.key === 'approvalStatus' || row.key === 'compoundingStatus').map(row => (
                  <div key={row.key}>
                    <dt className="mb-1 text-xs font-semibold text-ink-muted">{row.label}</dt>
                    <dd className="text-ink">
                      {row.unavailable ? 'No review on file' : row.display.split(' (')[0]}
                    </dd>
                  </div>
                ))}
              </dl>
              <Link href={`/catalog/${slug}#specification`} className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-accent underline-offset-4 hover:underline sm:px-5">
                View sources<span className="sr-only"> for {record.name}</span>
              </Link>
            </div>
          )
        })}
      </div>
    </section>
  )
}
