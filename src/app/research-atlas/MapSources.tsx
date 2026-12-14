import Link from 'next/link'
import type { Molecule } from '@/lib/map-summary'

export default function MapSources({ entry }: { entry: Molecule }) {
  const { name, slug, cid, approval, approvalDate, evidence } = entry
  const { verified, pubmed, registry, overdue } = evidence
  return (
    <div className="mt-2 text-xs leading-relaxed text-ink-muted">
      <p>Record verified <time dateTime={verified}>{verified}</time></p>
      {overdue.length > 0 && <p className="font-medium text-action">{overdue.join(' and ')} review overdue</p>}
      <details>
        <summary className="cursor-pointer py-2 font-semibold text-accent hover:underline">
          Sources and dates<span className="sr-only"> for {name}</span>
        </summary>
        <div className="space-y-1 border-t border-hairline pt-2">
          <p>{approval}{approvalDate && <> · <time dateTime={approvalDate}>{approvalDate}</time></>}</p>
          <p>PubMed retrieved <time dateTime={pubmed}>{pubmed}</time></p>
          <p>ClinicalTrials.gov retrieved <time dateTime={registry}>{registry}</time></p>
          {!evidence.citations && !evidence.studies && <p>No saved citations or studies in these snapshots.</p>}
          <a className="block py-1 text-accent underline" href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + cid}>PubChem CID {cid} ↗</a>
          <Link className="block py-1 font-semibold text-accent hover:underline" href={'/catalog/' + slug + '#compound-sources'}>
            View {name} sources →
          </Link>
        </div>
      </details>
    </div>
  )
}
