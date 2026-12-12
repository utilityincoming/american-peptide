import Link from 'next/link'
import { analyses, interpretation } from '@/lib/estimands'

export default function EstimandTable({ slug }: { slug: string }) {
  const study = analyses[slug]
  if (!study) return null
  return (
    <section className="my-6 space-y-3 text-sm">
      <table className="w-full text-left tabular-nums">
        <caption className="pb-3 text-left font-semibold">{study.trial}</caption>
        <thead><tr>
          <th scope="col" className="py-2 pr-4">Estimand</th>
          <th scope="col" className="py-2 text-right">{study.outcome}</th>
        </tr></thead>
        <tbody>
          {study.rows.map(([name, value]) => (
            <tr className="border-t border-hairline" key={name}>
              <th scope="row" className="py-2 pr-4 font-normal">{name}</th>
              <td className="text-right">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{interpretation} <Link href="/glp-1#estimands" className="text-accent underline">How to read these estimates</Link></p>
      <p className="text-xs text-ink-muted">
        <a className="underline" href={'https://pubmed.ncbi.nlm.nih.gov/' + study.pmid + '/'}>PMID {study.pmid}</a>
        {' · '}
        <a className="underline" href={'https://clinicaltrials.gov/study/' + study.registry + '?tab=results'}>{study.registry}</a>
      </p>
    </section>
  )
}
