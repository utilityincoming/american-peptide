import { networkHref, networkId, networkStudies } from '@/lib/network-studies'
import { studies } from '@/lib/connected-citations'
import SaveResearch from './SaveResearch'

export default function StudyLinks({ slugs }: { slugs: string[] }) {
  const related = studies.filter(study => study.compounds.some(slug => slugs.includes(slug)))
  const network = networkStudies.filter(t => t.compounds.some(slug => slugs.includes(slug)))
  if (!related.length && !network.length) return null

  return (
    <>
      {network.map(t => (
        <a key={networkId(t)} href={networkHref(networkId(t))} className="reference-link mr-4">
          {t.name} {t.kind === 'review' ? 'review' : 'trial'} in the research network →
        </a>
      ))}
      {related.length > 0 && (
      <details className="my-5 border-y border-hairline py-2 text-sm">
        <summary className="min-h-11 cursor-pointer content-center font-medium text-accent">
          Save studies to your evidence map · {related.length}
        </summary>
        <p className="mb-3 text-ink-muted">Studies involving at least one listed compound. Check the comparator in each trial before comparing results.</p>
        {related.map(study => (
          <div key={study.nct} className="flex flex-wrap items-center justify-between gap-x-5 border-t border-hairline py-2">
            <div>
              <a className="inline-flex min-h-11 items-center text-accent underline" href={`https://pubmed.ncbi.nlm.nih.gov/${study.pmid}/`}>{study.name} · PMID {study.pmid}</a>
              <p className="text-ink-muted">{study.area} · Phase {study.phase} · {study.comparator}</p>
            </div>
            <SaveResearch kind="article" title={study.title} value={study.pmid} studyName={study.name} />
          </div>
        ))}
        <a className="inline-flex min-h-11 items-center text-accent" href="/workspace#evidence-map">Open evidence map →</a>
      </details>
      )}
    </>
  )
}
