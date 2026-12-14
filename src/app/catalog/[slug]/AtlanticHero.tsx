import type { ReactNode } from 'react'
import { EvidenceFloor } from '@/components/evidence'
import { MapNotes, MonographMap } from '@/components/graphics/MonographMap'
import { formulaParts } from '@/lib/chemical-formula'
import { isUnavailable, type CompoundRecord } from '@/lib/compound-record'
import type { CompoundView } from '@/lib/compound-presenter'
import { catalogClaims, isLoadBearing } from '@/lib/evidence/from-catalog'

type Introduction = {
  family: string
  summary: string
  study: string
  evidence: string
  pmid: string
}

export const introductions = new Map<string, Introduction>([
  ['semaglutide', {
    family: 'GLP-1 receptor agonist',
    summary: 'Researchers study how semaglutide affects blood glucose, body weight and cardiovascular outcomes.',
    study: 'Human trial',
    evidence: 'STEP 1 compared semaglutide with placebo over 68 weeks. Participants had overweight or obesity and did not have diabetes.',
    pmid: '33567185',
  }],
  ['bpc-157', {
    family: 'Gastric pentadecapeptide',
    summary: 'Researchers study this synthetic peptide in models of tendon, ligament and gastrointestinal injury. Research use only.',
    study: 'Animal study',
    evidence: 'Researchers studied Achilles tendon repair in rats. This experiment cannot establish whether BPC-157 improves healing in people.',
    pmid: '14554208',
  }],
  ['ghk-cu', {
    family: 'Copper-binding tripeptide',
    summary: 'This naturally occurring peptide binds copper. Researchers study the complex in skin and hair biology.',
    study: 'Cells and tissue',
    evidence: 'Researchers studied GHK-Cu and hyaluronic acid together in fibroblasts and skin samples. These tests cannot establish a clinical benefit.',
    pmid: '37062921',
  }],
])

type Props = {
  intro?: Introduction
  record: CompoundRecord
  view: CompoundView
  facts: [string, string][]
  verification: ReactNode
  children: ReactNode
}

export function MonographTitle({ intro, record, view, facts, verification, children }: Props) {
  if (!intro) return <div className="mx-auto max-w-6xl">{children}{verification}</div>

  const { slug, compoundingStatus } = record
  const approval = view.spec.find(row => row.key === 'approvalStatus')
  const policy = view.spec.find(row => row.key === 'compoundingStatus')
  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid items-center gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="min-w-0">
          <p className="atlantic-family">{intro.family}</p>
          <h1>{view.name}</h1>
          <p className="text-base leading-relaxed text-[#dbe9f4] lg:text-xl">{intro.summary}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <EvidenceFloor claims={catalogClaims({ slug })} loadBearing={isLoadBearing} showDistribution={false} className="atlantic-tier" />
            <a href="#specification" className="rounded-sm border border-[#7b9faa] px-2 py-1 hover:underline">
              {approval?.display.split(' (')[0] ?? 'FDA status unresolved'}
            </a>
          </div>
          <dl className="mt-5 flex flex-wrap justify-between gap-3 border-t border-white/25 pt-4 lg:mt-8 lg:pt-6">
            {facts.slice(0, 3).map(([label, value]) => (
              <div key={label}>
                <dt className="text-micro text-[#b4cfdd]">{label}</dt>
                <dd className="mt-1 font-scientific text-sm font-medium tabular-nums sm:text-lg">
                  {label === 'Formula' ? formulaParts(value).map((part, i) =>
                    part.subscript ? <sub key={i}>{part.text}</sub> : part.text
                  ) : value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <MonographMap slug={slug} captionId="map-notes" />
      </div>
      <div className="atlantic-notes">
        <div>
          <p className="text-micro text-accent">Evidence · {intro.study}</p>
          <p>{intro.evidence}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <a href={'https://pubmed.ncbi.nlm.nih.gov/' + intro.pmid + '/'}>PMID {intro.pmid} ↗</a>
            <a href="#evidence">Research findings ↓</a>
          </div>
        </div>
        <div>
          <p className="text-micro text-accent">US regulatory status</p>
          <p>{isUnavailable(compoundingStatus) ? policy?.display : compoundingStatus.detail}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {approval?.source?.href && <a href={approval.source.href}>Drugs@FDA ↗</a>}
            {policy?.source?.href && <a href={policy.source.href}>503A source ↗</a>}
          </div>
          {!isUnavailable(compoundingStatus) && compoundingStatus.asOf && (
            <p className="text-small text-ink-muted">Policy checked <time dateTime={compoundingStatus.asOf}>{compoundingStatus.asOf}</time></p>
          )}
        </div>
        <div id="map-notes">
          <p className="text-micro text-accent">Reading the map</p>
          <p><MapNotes slug={slug} inline /></p>
        </div>
      </div>
      <div className="atlantic-footer">
        {verification}
        <details>
          <summary className="cursor-pointer text-sm text-[#baf4e6]">Aliases, evidence breakdown &amp; related research</summary>
          <div className="mt-4 rounded-md bg-surface p-4 text-ink sm:p-6">
            <p className="mb-4 text-sm">The evidence floor shows the lowest level of evidence supporting the main research findings. It excludes chemical identity and community presets.</p>
            {children}
          </div>
        </details>
      </div>
    </div>
  )
}
