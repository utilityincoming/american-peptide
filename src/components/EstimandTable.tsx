import Link from 'next/link'
import { estimandHeading, interpretation, analyses, percent, supplementalResults, trialCaption, trialRows, type TrialCompound } from '@/lib/estimands'

export function TrialTable({ compound }: { compound: TrialCompound }) {
  const study = analyses[compound.slug]
  return (
    <table data-study={compound.slug} className="w-full text-left tabular-nums">
      <caption className="pb-3 text-left font-semibold">{trialCaption(study)}</caption>
      <thead><tr>
        <th scope="col" className="py-2 pr-4">Estimand or arm</th>
        <th scope="col" className="py-2 text-right">{study.unit}</th>
      </tr></thead>
      <tbody>
        {trialRows(compound).map(({ label, value }) => (
          <tr className="border-t border-hairline" key={label}>
            <th scope="row" className="py-2 pr-4 font-normal">{label}</th>
            <td className="text-right">{percent(value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function EstimandTable({ compound }: { compound: TrialCompound }) {
  const study = analyses[compound.slug]
  const supplement = supplementalResults[study.nct]
  return (
    <section id="estimands" className="my-6 space-y-3 text-small">
      <h2 className="text-h2">{estimandHeading}</h2>
      <TrialTable compound={compound} />
      <p>{interpretation} <Link href="/glp-1#estimands" className="text-accent underline">How to read these estimates</Link></p>
      <p className="text-small text-ink-muted">
        <a className="underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + study.pmid + '/'}>PMID {study.pmid}</a>
        {' · '}
        <a className="underline" href={'https://clinicaltrials.gov/study/' + study.nct + '?tab=results'}>{study.nct}</a>
        {supplement && (
          <a className="ml-2 underline" href={supplement.href}>{supplement.label}</a>
        )}
      </p>
    </section>
  )
}
