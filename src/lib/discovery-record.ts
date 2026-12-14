import { approvalFilter, mechanismKey } from './catalog-discovery'
import { getCompoundRecord } from './compound-records'
import { catalogClaims, isLoadBearing } from './evidence/from-catalog'
import { computeEvidenceFloor } from './evidence/types'
import { evidenceSnapshot } from './evidence-snapshot'
import type { Peptide } from './peptides'
import { getAreasForPeptide } from './research-areas'

export function discoveryRecord(p: Peptide) {
  const record = getCompoundRecord(p.slug)!
  return {
    evidence: evidenceSnapshot(record),
    floor: computeEvidenceFloor(catalogClaims(p), isLoadBearing)?.floor,
    areas: getAreasForPeptide(p).map(area => area.slug),
    mechanism: mechanismKey(p.mechanism ?? ''),
    approval: approvalFilter(record.approvalStatus),
  } as const
}
