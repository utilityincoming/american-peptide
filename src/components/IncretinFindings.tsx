import type { SourceRef } from '@/lib/compound-presenter'
import { analyses } from '@/lib/estimands'
import type { incretins } from '@/lib/incretins'

type Compound = typeof incretins[number]

// Study identifiers are paired by publication, never by the order of PubMed search results.
const publications: Record<string, { type: 'Clinical trial' | 'Preclinical + clinical'; doi?: string; nct?: string }> = {
  '35985340': { type: 'Preclinical + clinical' },
  '37366315': { type: 'Clinical trial' },
  '38912654': { type: 'Clinical trial' },
  '40162642': { type: 'Clinical trial' },
  '40305708': { type: 'Clinical trial' },
  '33567185': { type: 'Clinical trial', doi: '10.1056/NEJMoa2032183', nct: analyses.semaglutide.nct },
  '37952131': { type: 'Clinical trial', doi: '10.1056/NEJMoa2307563', nct: 'NCT03574597' },
  '35658024': { type: 'Clinical trial', nct: analyses.tirzepatide.nct },
  '40353578': { type: 'Clinical trial', doi: '10.1056/NEJMoa2416394', nct: 'NCT05822830' },
  '34170647': { type: 'Clinical trial', doi: '10.1056/NEJMoa2107519', nct: 'NCT03987919' },
  '41406444': { type: 'Clinical trial', doi: '10.1056/NEJMoa2505928', nct: 'NCT04255433' },
  '37385280': { type: 'Clinical trial', doi: '10.1016/S0140-6736(23)01053-X', nct: 'NCT04867785' },
  '38858523': { type: 'Clinical trial', doi: '10.1038/s41591-024-03018-2', nct: 'NCT04881760' },
  '43001755': { type: 'Clinical trial', doi: '10.1056/NEJMoa2610676', nct: analyses.retatrutide.nct },
}

// Semaglutide's catalog summary names the studies without inline identifiers.
const semaglutideStudies: Record<string, [string, string][]> = {
  'Weight management': [['STEP 1', analyses.semaglutide.pmid]],
  'Cardiovascular outcomes': [['SELECT', '37952131'], ['SOUL', '40162642']],
  MASH: [['ESSENCE', '40305708']],
}

const link = 'text-accent underline underline-offset-4 wrap-anywhere'

function StudyLinks({ name, pmid }: { name: string; pmid: string }) {
  const { doi, nct } = publications[pmid] ?? {}
  return (
    <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small">
      {name && <span className="font-medium text-ink-muted">{name}</span>}
      <a className={link} href={`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`}>PMID {pmid}</a>
      {doi && <a className={link} href={`https://doi.org/${doi}`}>DOI {doi}</a>}
      {nct && <a className={link} href={`https://clinicaltrials.gov/study/${nct}`}>{nct}</a>}
    </p>
  )
}

export default function IncretinFindings({ compound, findings, approval }: {
  compound: Compound
  findings: string[]
  approval?: SourceRef
}) {
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t-2 border-ink bg-wash px-4 py-3 text-small">
        <span className="text-micro text-ink-muted">US regulatory status</span>
        <strong>{compound.status}</strong>
        {approval?.href && <a className={link} href={approval.href}>{approval.label}</a>}
      </div>
      <ul className="divide-y divide-hairline border-b border-hairline">
        {findings.map(item => {
          const [heading, ...rest] = item.split(' — ')
          const description = (rest.length ? rest.join(' — ') : item)
            .replace(/ \(PMID \d+\)\.$/, '.')
            .replace(/^[a-z]/, letter => letter.toUpperCase())
          const pmid = item.match(/ \(PMID (\d+)\)\.$/)?.[1]
          const studies = pmid ? [['', pmid]] : compound.slug === 'semaglutide' ? semaglutideStudies[heading] : undefined
          const labeling = compound.slug === 'semaglutide' && ['Glycemic control', 'Half-life engineering'].includes(heading)
          const type = labeling ? 'Pharmacology' : studies && publications[studies[0][1]]?.type
          return (
            <li key={heading} className="py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-h3">{heading}</h3>
                {type && <span className={type === 'Clinical trial' ? 'text-micro text-accent' : 'text-micro text-ink-muted'}>{type}</span>}
              </div>
              <p className="mt-1 text-body">{description}</p>
              {studies?.map(([name, id]) => <StudyLinks key={id} name={name} pmid={id} />)}
              {labeling && (
                <p className="mt-2 flex flex-wrap gap-x-4 text-small">
                  <a className={link} href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=209637">Ozempic · FDA labeling</a>
                  <a className={link} href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=213051">Rybelsus · FDA labeling</a>
                </p>
              )}
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-small text-ink-muted">
        Clinical trials study people. Preclinical studies use laboratory or animal models.
        A registry entry describes a study and may include results. FDA approval applies to specific products and uses.
      </p>
    </>
  )
}
