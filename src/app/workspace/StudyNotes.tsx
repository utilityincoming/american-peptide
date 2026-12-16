import type { Study } from '@/lib/connected-citations'

export default function StudyNotes({ study }: { study: Study }) {
  return (
    <div className="mt-3 border-l-2 border-[var(--crest-coral)] bg-wash p-4 text-sm leading-relaxed">
      <p>{study.limitation}</p>
      {study.secondary && (
        <a className="library-action" href={`https://pubmed.ncbi.nlm.nih.gov/${study.secondary.pmid}/`} rel="noreferrer">
          Secondary analysis · {study.secondary.label} · PMID {study.secondary.pmid}
        </a>
      )}
    </div>
  )
}
