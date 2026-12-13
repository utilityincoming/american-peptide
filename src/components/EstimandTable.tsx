import Link from 'next/link'
import { estimandHeading, interpretation, strategyLabels, supplementalResults, type TrialAnalysis } from '@/lib/estimands'

export default function EstimandTable(study: TrialAnalysis) {
  const supplement = supplementalResults[study.nct]
  return (
    <section id="estimands" className="my-6 space-y-3 text-sm">
      <h3 className="text-lg font-semibold">{estimandHeading}</h3>
      <table className="w-full text-left tabular-nums">
        <caption className="pb-3 text-left font-semibold">{study.trial} · {study.dose} · {study.weeks} weeks</caption>
        <thead><tr>
          <th scope="col" className="py-2 pr-4">Estimand</th>
          <th scope="col" className="py-2 text-right">{study.unit}</th>
        </tr></thead>
        <tbody>
          {study.rows.map(({ strategy, value }) => (
            <tr className="border-t border-hairline" key={strategy}>
              <th scope="row" className="py-2 pr-4 font-normal">{strategyLabels[strategy]}</th>
              <td className="text-right">{value > 0 ? '+' : value < 0 ? '−' : ''}{Math.abs(value).toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{interpretation} <Link href="/glp-1#estimands" className="text-accent underline">How to read these estimates</Link></p>
      <p className="text-xs text-ink-muted">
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
