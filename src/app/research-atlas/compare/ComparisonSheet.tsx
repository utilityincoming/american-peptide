import { useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { mapSummary, phase, type Molecule } from '@/lib/map-summary'

const style = `
body{max-width:780px;margin:4% auto;padding:0 4%;font:15px/1.55 system-ui;color:#102e4b}
.title,h2{font-family:Georgia,serif;line-height:1.2}
.brand{border-bottom:3px solid #00617c;padding-bottom:10px;font-weight:bold}
.columns{display:grid;grid-template-columns:1fr 1fr;gap:4%}
article{min-width:0;overflow-wrap:anywhere}
img{width:100%;height:160px;background:#fffcf4}
a{color:#00617c}
.notes{border-top:1px solid #cad8d9;margin-top:1em;padding-top:1em;font-size:13px}
@media print{body{margin:0;font-size:11pt}img{height:35mm}}
`

export default function ComparisonSheet({ pair, href }: { pair: Molecule[]; href: string }) {
  const sheet = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(false)
  const summary = mapSummary(pair)

  async function download() {
    setError(false)
    const copy = sheet.current!.cloneNode(true) as HTMLDivElement
    try {
      await Promise.all(pair.map(async (m, i) => {
        const response = await fetch(m.path + '-thumb.svg')
        if (!response.ok) throw new Error(m.slug)
        const image = document.createElement('img')
        image.alt = m.name + ' heavy atom map'
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(await response.text())
        copy.querySelectorAll('article')[i].prepend(image)
      }))
      const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>American Peptide · Molecular comparison</title><style>' + style + '</style><body>' + copy.innerHTML + '</body></html>'
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
      link.download = pair.map(m => m.slug).join('-vs-') + '.html'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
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
