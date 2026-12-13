import { stages, type CatalogEvidence } from '@/lib/catalog-evidence'

export default function EvidenceLine({ record }: { record: CatalogEvidence }) {
  const { citations, studies, stage } = record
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
        {label}
      </span>
      <span>{studies > 0 && <>{studies} {studies === 1 ? 'study' : 'studies'} · </>}{citations} {citations === 1 ? 'citation' : 'citations'}</span>
    </div>
  )
}
