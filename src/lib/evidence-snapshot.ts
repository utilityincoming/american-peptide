import { catalogEvidence } from './catalog-evidence'
import { staleFields, type CompoundRecord } from './compound-record'

// The record review and the two independent search snapshots can have different dates.
export function evidenceSnapshot(record: CompoundRecord, today = new Date().toISOString().slice(0, 10)) {
  return {
    ...catalogEvidence(record),
    verified: record.lastVerified,
    pubmed: record.pmids.retrieved,
    registry: record.trials.retrieved,
    overdue: staleFields(record, today).map(({ field }) =>
      field === 'compoundingStatus' ? 'Compounding' : field === 'approvalStatus' ? 'Approval' : field),
  }
}

export type EvidenceSnapshot = ReturnType<typeof evidenceSnapshot>
