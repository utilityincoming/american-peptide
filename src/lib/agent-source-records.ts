import type { EvidenceModel } from './agent-evidence'
import { recordUrl, type RecordKind } from './record-links'

export interface AgentSource {
  title: string
  label: string
  url: string
  passage: string | null
  models: EvidenceModel[]
  note?: string
  pmid?: string
  preferredPdbs?: string[] // When set, restrict verified structures to these deposits.
}

export interface CitedRecord {
  key: string
  source: AgentSource
  retracted?: boolean
}

const clean = (v: unknown) => typeof v === 'string' && !v.includes('[removed:') ? v.trim() : ''

// The prompt sanitizer escapes angle brackets to protect its data boundary.
// Restore numeric comparisons only in the plain-text React excerpt.
function passage(value: unknown) {
  return clean(value).replace(/[‹›](?=\s*=?\s*[-+−]?[\d.])/g, sign => sign === '‹' ? '<' : '>') || null
}

// Input is the sanitized, structured lookup that actually reached this model
// round. Never interpret model prose or a pasted link as source material.
export function toolRecords(tool: string, data: unknown): CitedRecord[] {
  if (!data || typeof data !== 'object') return []
  const payload = data as Record<string, unknown>
  const records: CitedRecord[] = []
  function add(kind: RecordKind, id: unknown, source: Omit<AgentSource, 'url'>, retracted = false) {
    const url = recordUrl(kind, id)
    if (url) records.push({ key: kind.toUpperCase() + ':' + id, source: { ...source, url }, ...(retracted && { retracted }) })
  }
  if (tool === 'search_pubmed' && Array.isArray(payload.articles)) {
    for (const article of payload.articles) {
      if (!article) continue
      // Keep a tombstone so a live retraction also blocks a cached catalog summary.
      if (article.retracted) {
        add('pmid', article.pmid, { title: 'Retracted publication', label: 'PMID ' + article.pmid, models: [], passage: null }, true)
        continue
      }
      const models: EvidenceModel[] = Array.isArray(article.models)
        ? article.models.filter((m: unknown) => m === 'Human' || m === 'Animal' || m === 'In vitro') : []
      const role = article.evidenceRole
      const label = clean(article.publicationLabel)
      add('pmid', article.pmid, {
        title: clean(article.title) || 'PubMed record',
        label: 'PMID ' + article.pmid + (clean(article.passage) ? ' · Abstract' : ''),
        passage: passage(article.passage),
        models,
        note: role === 'secondary' || role === 'commentary' ? label
          : [label, models.length ? '' : 'Study model unclear'].filter(Boolean).join(' · '),
      })
    }
  }
  if (tool === 'search_clinical_trials' && Array.isArray(payload.studies)) {
    for (const study of payload.studies) {
      if (!study) continue
      add('nct', study.nctId, {
        title: clean(study.title) || 'ClinicalTrials.gov record',
        label: study.nctId + ' · Registration',
        models: ['Human'],
        passage: passage(study.passage),
        note: 'This registry entry describes the study plan. Registration alone cannot establish an effect.',
      })
    }
  }
  if (tool === 'search_pubchem') {
    const formula = clean(payload.molecularFormula)
    const weight = clean(payload.molecularWeight)
    add('cid', payload.cid, {
      title: 'PubChem compound record',
      label: 'CID ' + payload.cid,
      models: [],
      passage: [formula && 'Molecular formula · ' + formula, weight && 'Molecular weight · ' + weight + ' g/mol'].filter(Boolean).join('\n') || null,
      note: 'Chemical identity',
    })
  }
  if (tool === 'search_uniprot' && Array.isArray(payload.entries)) {
    for (const entry of payload.entries) {
      if (!entry) continue
      add('uniprot', entry.accession, {
        title: clean(entry.name) || 'Protein record',
        label: 'UniProt ' + entry.accession,
        models: [],
        passage: passage(entry.function),
        note: 'Protein function',
      })
    }
  }
  return records
}
