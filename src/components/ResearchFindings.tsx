import Link from 'next/link'
import type { DatedField } from '@/lib/compound-record'
import { FDA_CAT2 } from '@/lib/regulatory-503a'
import type { SourceRef } from '@/lib/compound-presenter'
import { analyses } from '@/lib/estimands'

const evidenceNotes: Record<string, string> = {
  'bpc-157': 'The human reports lacked control groups. They cannot establish whether BPC-157 caused the reported changes.',
  epitalon: 'Telomere changes in cultured cells do not establish a lifespan benefit in people. The parent extract is a different preparation.',
  dsip: 'A study of 14 adults leaves the effect on sleep uncertain.',
}

export function hasEvidenceNotes(slug: string) {
  return Object.hasOwn(evidenceNotes, slug)
}

// Study identifiers are paired by publication, never by the order of PubMed search results.
const publications: Record<string, { type: string; name?: string; doi?: string; nct?: string }> = {
  '27847966': { type: 'Cells + animals', doi: '10.1007/s00109-016-1488-y' },
  '29998800': { type: 'Preclinical review', doi: '10.2174/1381612824666180712110447' },
  '14554208': { type: 'Animals + cells', name: 'Staresinic et al.', doi: '10.1016/s0736-0266(03)00110-4' },
  '21030672': { type: 'Cell study', name: 'Chang et al.', doi: '10.1152/japplphysiol.00945.2010' },
  '42885452': { type: 'Systematic review', doi: '10.52628/92.3.15837' },
  '12937682': { type: 'Cell study', doi: '10.1023/a:1025493705728' },
  '40908429': { type: 'Cell study', name: 'Original article', doi: '10.1007/s10522-025-10315-x' },
  '41240216': { type: 'Correction', name: 'Correction', doi: '10.1007/s10522-025-10326-8' },
  '14501183': { type: 'Animal study', doi: '10.1023/a:1025114230714' },
  '9701766': { type: 'Animal study · extract', doi: '10.1016/s0047-6374(98)00034-7' },
  '265572': { type: 'Animal study', doi: '10.1073/pnas.74.3.1282' },
  '3622582': { type: 'Clinical trial', doi: '10.1159/000116143' },
  '16539679': { type: 'Review', doi: '10.1111/j.1471-4159.2006.03693.x' },
  '3550726': { type: 'Review', doi: '10.1016/0196-9781(86)90148-8' },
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

function PubMedLink({ pmid }: { pmid: string }) {
  return <a className={link} href={`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`}>PMID {pmid}</a>
}

function StudyLinks({ name, pmid, inline }: { name: string; pmid: string; inline: boolean }) {
  const { doi, nct } = publications[pmid] ?? {}
  return (
    <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small">
      {name && <span className="font-medium text-ink-muted">{name}</span>}
      {!inline && <PubMedLink pmid={pmid} />}
      {doi && <a className={link} href={`https://doi.org/${doi}`}>DOI {doi}</a>}
      {nct && <a className={link} href={`https://clinicaltrials.gov/study/${nct}`}>{nct}</a>}
    </p>
  )
}

export default function ResearchFindings({ compound, findings, approval, compounding, overdue }: {
  compound: { slug: string; status: string }
  findings: string[]
  approval?: SourceRef
  compounding?: SourceRef
  overdue?: DatedField
}) {
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t-2 border-ink bg-wash px-4 py-3 text-small">
        <span className="text-micro text-ink-muted">US regulatory status</span>
        <strong>{compound.status}</strong>
        {approval?.href && <a className={link} href={approval.href}>{approval.label}</a>}
      </div>
      {compounding?.href && (
        <div className="border-b border-hairline px-4 py-3 text-small">
          <strong>503A compounding</strong>
          {overdue && (
            <span className="text-ink-muted"> · Record dated <time dateTime={overdue.asOf}>{overdue.asOf}</time> · Review overdue</span>
          )}
          <p className="mt-1">An advisory vote does not authorize compounding. The meeting materials describe the proposal.</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <a className={link} href={compounding.href}>FDA meeting materials</a>
            <a className={link} href={FDA_CAT2.url}>FDA safety concerns</a>
          </div>
        </div>
      )}
      <ul className="divide-y divide-hairline border-b border-hairline">
        {findings.map(item => {
          const [heading, ...rest] = item.split(' — ')
          const description = (rest.length ? rest.join(' — ') : item)
            .replace(/ \(PMID \d+\)\.$/, '.')
            .replace(/^[a-z]/, letter => letter.toUpperCase())
          const studies = compound.slug === 'semaglutide'
            ? semaglutideStudies[heading]
            : Array.from(item.matchAll(/PMID (\d+)/g), ([, id]) => [publications[id]?.name ?? '', id])
          const labeling = compound.slug === 'semaglutide' && ['Glycemic control', 'Half-life engineering'].includes(heading)
          const comparison = compound.slug === 'bpc-157' && heading === 'Mechanistic contrast with TB-500'
          const regulatory = compound.slug === 'dsip' && heading === 'Regulatory'
          const type = labeling ? 'Pharmacology'
            : comparison ? 'Catalog comparison'
            : regulatory ? 'Reported vote'
            : studies?.length ? publications[studies[0][1]]?.type
            : 'Evidence summary'
          return (
            <li key={heading} className="py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-h3">{heading}</h3>
                {type && <span className={type === 'Clinical trial' ? 'text-micro text-accent' : 'text-micro text-ink-muted'}>{type}</span>}
              </div>
              <p className="mt-1 text-body">
                {description.split(/(PMID \d+)/).map((part, index) => /^PMID \d+$/.test(part)
                  ? <PubMedLink key={index} pmid={part.slice(5)} />
                  : part)}
              </p>
              {studies?.map(([name, id]) => <StudyLinks key={id} name={name} pmid={id} inline={description.includes(`PMID ${id}`)} />)}
              {comparison && <p className="mt-2 text-small"><Link className={link} href="/catalog/tb-500">TB-500 monograph</Link></p>}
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
        {evidenceNotes[compound.slug] ?? (<>
          Clinical trials study people. Preclinical studies use laboratory or animal models.
          A registry entry describes a study and may include results. FDA approval applies to specific products and uses.
        </>)}
      </p>
    </>
  )
}
