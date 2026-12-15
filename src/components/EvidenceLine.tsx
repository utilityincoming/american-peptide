import type { EvidenceSnapshot } from '@/lib/evidence-snapshot'
import { stages } from '@/lib/catalog-evidence'

export default function EvidenceLine({ record }: { record: EvidenceSnapshot }) {
  const { citations, studies, stage, verified, pubmed, registry, overdue } = record
  const label = stages.find(([key]) => key === stage)?.[1]
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-ink-muted">
      <span className="inline-flex items-center gap-1.5 font-medium text-ink">
        {studies > 0 && stage !== 'unphased' && (
          <svg aria-hidden="true" viewBox="0 0 40 12" className="h-3 w-10 text-accent">
            <path d="M4 6H36" stroke="currentColor" opacity=".45" />
            {[4, 12, 20, 28, 36].map((x, i) => (
              <circle key={x} cx={x} cy="6" r={stage === stages[i][0] ? 3.5 : 1.5} fill="currentColor" />
            ))}
          </svg>
        )}
        {stage === 'none' ? 'No registered study listed' : label}
      </span>
      <span>{studies > 0 && <>{studies} {studies === 1 ? 'study' : 'studies'} · </>}{citations} {citations === 1 ? 'citation' : 'citations'}</span>
      <span className="w-full leading-relaxed">
        Record verified <time className="whitespace-nowrap" dateTime={verified}>{verified}</time>
        <br />
        {pubmed === registry ? <>PubMed and ClinicalTrials.gov retrieved <time className="whitespace-nowrap" dateTime={registry}>{registry}</time></> : (
          <>PubMed retrieved <time className="whitespace-nowrap" dateTime={pubmed}>{pubmed}</time> · ClinicalTrials.gov retrieved <time className="whitespace-nowrap" dateTime={registry}>{registry}</time></>
        )}
      </span>
      {overdue.length > 0 && <span className="font-medium text-action">{overdue.join(' and ')} review overdue</span>}
    </div>
  )
}
