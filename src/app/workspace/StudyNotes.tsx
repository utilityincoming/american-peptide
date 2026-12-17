import { networkHref, networkStudies } from '@/lib/network-studies'
import type { Study } from '@/lib/connected-citations'

export default function StudyNotes({ study }: { study: Study }) {
  const trial = networkStudies.find(t => t.nct === study.nct)
  return (
    <div className="mt-3 border-l-2 border-[var(--crest-coral)] bg-wash p-4 text-sm leading-relaxed">
      {trial && <p className="mb-2">{trial.arms} · {trial.endpoint}</p>}
      <p>{study.limitation}</p>
      {trial && <a className="library-action" href={networkHref(trial.nct)}>Explore {trial.name} in the research network →</a>}
      {study.secondary && (
        <a className="library-action" href={`https://pubmed.ncbi.nlm.nih.gov/${study.secondary.pmid}/`} rel="noreferrer">
          Secondary analysis · {study.secondary.label} · PMID {study.secondary.pmid}
        </a>
      )}
    </div>
  )
}
