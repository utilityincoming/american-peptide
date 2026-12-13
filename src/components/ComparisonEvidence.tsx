import { hasAtlasFigures } from '@/lib/atlas-figures'
import { AtlasProfile } from './graphics/AtlasFigures'
import Link from 'next/link'
import { catalogEvidence } from '@/lib/catalog-evidence'
import { getCompoundRecord } from '@/lib/compound-records'
import { staleFields } from '@/lib/compound-record'
import { presentCompound } from '@/lib/compound-presenter'
import EvidenceLine from './EvidenceLine'

export default function ComparisonEvidence({ slugs }: { slugs: string[] }) {
  const today = new Date().toISOString().slice(0, 10)
  const columns = slugs.length === 4 ? 'lg:grid-cols-4' : slugs.length === 3 ? 'md:grid-cols-3' : ''
  return (
    <section aria-labelledby="comparison-evidence">
      <h2 id="comparison-evidence" className="scroll-mt-24 font-serif text-2xl font-semibold text-ink">Evidence and US regulatory status</h2>
      <p className="mt-2 mb-4 max-w-prose text-sm leading-relaxed text-ink-muted">
        The highest listed phase and counts come from saved ClinicalTrials.gov and PubMed records.
        Registration does not establish efficacy. FDA approval applies to specific products and uses.
      </p>
      <div className={`grid grid-cols-2 gap-px border-t-2 border-ink bg-hairline pb-px ${columns}`}>
        {slugs.map(slug => {
          const record = getCompoundRecord(slug)
          if (!record) throw new Error(`Missing comparison record for ${slug}`)
          const { spec } = presentCompound(record)
          const overdue = staleFields(record, today)
          return (
            <div key={slug} className="row-span-4 grid min-w-0 grid-cols-1 grid-rows-subgrid bg-panel text-sm wrap-anywhere">
              <h3 className="bg-wash p-3 font-serif text-lg font-semibold text-ink sm:px-5 sm:text-xl">{record.name}</h3>
              <div className="p-3 sm:px-5">
                <EvidenceLine record={catalogEvidence(record)} />
                {hasAtlasFigures(slug) && <AtlasProfile record={record} compact />}
              </div>
              <dl className="space-y-3 border-t border-hairline p-3 sm:px-5">
                {spec.filter(row => row.key === 'approvalStatus' || row.key === 'compoundingStatus').map(row => (
                  <div key={row.key}>
                    <dt className="mb-1 text-xs font-semibold text-ink-muted">{row.label}</dt>
                    <dd className="text-ink">
                      {row.unavailable ? 'No review on file' : row.display.split(' (')[0]}
                      {overdue.some(field => field.field === row.key) && (
                        <span className="mt-1 block text-xs font-medium text-action">Review overdue</span>
                      )}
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
