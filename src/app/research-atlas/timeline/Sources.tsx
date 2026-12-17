import type { Trial } from './trials'

export default function Sources({ trial }: { trial: Trial }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 text-sm text-accent">
      <a className="inline-flex min-h-11 items-center hover:underline" href={'https://clinicaltrials.gov/study/' + trial.nct}>{trial.nct} →</a>
      <a className="inline-flex min-h-11 items-center hover:underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + trial.pmid + '/'}>Primary paper · PMID {trial.pmid} →</a>
      {trial.secondary && (
        <a className="inline-flex min-h-11 items-center hover:underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + trial.secondary.pmid + '/'}>
          Secondary analysis · {trial.secondary.label} · PMID {trial.secondary.pmid} →
        </a>
      )}
    </div>
  )
}
