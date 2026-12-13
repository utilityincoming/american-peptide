import type { CompoundRecord } from './compound-record'

export const sources = [
  ['pubmed', 'PubMed citations'],
  ['trials', 'Registered studies'],
  ['both', 'Both sources'],
  ['none', 'Neither source listed'],
] as const

export const stages = [
  ['early', 'Early phase 1'],
  ['1', 'Phase 1'],
  ['2', 'Phase 2'],
  ['3', 'Phase 3'],
  ['4', 'Phase 4'],
  ['unphased', 'Phase unspecified'],
  ['none', 'No study listed'],
] as const

type Stage = typeof stages[number][0]
export type CatalogEvidence = { citations: number; studies: number; stage: Stage }

// Registry matches are a snapshot. A phase describes a study, not its outcome.
export function catalogEvidence({ trials, pmids }: Pick<CompoundRecord, 'trials' | 'pmids'>): CatalogEvidence {
  const phases = new Set(trials.items.flatMap(item => item.phases))
  const highest = stages.findLast(([key]) =>
    phases.has(key === 'early' ? 'EARLY_PHASE1' : 'PHASE' + key)
  )
  return {
    citations: pmids.items.length,
    studies: trials.items.length,
    stage: highest?.[0] ?? (trials.items.length ? 'unphased' : 'none'),
  }
}

export function matchesEvidence(record: CatalogEvidence, source: string | null, phase: string | null) {
  if (phase && record.stage !== phase) return false
  switch (source) {
    case 'pubmed': return record.citations > 0
    case 'trials': return record.studies > 0
    case 'both': return record.citations > 0 && record.studies > 0
    case 'none': return !record.citations && !record.studies
    default: return true
  }
}
