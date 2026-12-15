import { useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { mapSummary, phase, type Molecule } from '@/lib/map-summary'

export default function ComparisonSheet({ pair, href }: { pair: Molecule[]; href: string }) {
  const sheet = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(false)
  const summary = mapSummary(pair)

  async function download() {
    setError(false)
    const copy = sheet.current!.cloneNode(true) as HTMLDivElement
    try {
      const { downloadSheet } = await import('./download-sheet')
      await downloadSheet(copy, pair)
    } catch {
      setError(true)
    }
  }

  return (
    <>
      <button className="reference-link" onClick={download}><Download size={16} /> Download sheet</button>
      {error && <p role="alert">Could not load both maps. Please try again.</p>}
      <div hidden ref={sheet}>
        <div className="brand">American Peptide · Research atlas</div>
        <div className="title" style={{ fontSize: 30, marginBlock: 16 }}>Molecular comparison</div>
        <div className="columns">
          {pair.map((m, i) => (
            <article key={m.slug}>
              <h2>{i ? 'B' : 'A'} · {m.name}</h2>
              <strong>{m.mass} Da · {m.formula}</strong>
              <p>{phase(m)} · Verified {m.evidence.verified}<br />
                {m.evidence.studies} studies · Registry {m.evidence.registry}<br />
                {m.evidence.citations} citations · PubMed {m.evidence.pubmed}</p>
              <a href={'https://americanpeptide.com/catalog/' + m.slug}>Compound record</a><br />
              <a href={'https://pubchem.ncbi.nlm.nih.gov/compound/' + m.cid}>PubChem CID {m.cid}</a><br />
              {m.pmid && <a href={'https://pubmed.ncbi.nlm.nih.gov/' + m.pmid + '/'}>PMID {m.pmid}</a>}<br />
              {m.nct && <a href={'https://clinicaltrials.gov/study/' + m.nct}>{m.nct}</a>}
            </article>
          ))}
        </div>
        <p><strong>{summary.mass}</strong><br />{summary.formula}</p>
        <div className="notes">
          <strong>Research use only.</strong> Counts describe saved records. Example citations and registry matches do not establish efficacy or approval.
          Maps use independent scales and omit hydrogen, bond order and stereochemistry.
          {summary.elements.has('Cu') && ' GHK-Cu shows the anion with dashed copper contacts. Formula and mass refer to the neutral form.'}
          <p><a href={'https://americanpeptide.com' + href}>Reopen this comparison</a></p>
        </div>
      </div>
    </>
  )
}
