import { approvalFilter, approvalFilters } from './catalog-discovery'
import { mapBase, mapSlugs } from './map-comparison'
import { getCompoundRecord } from './compound-records'
import { catalogClaims, isLoadBearing } from './evidence/from-catalog'
import { computeEvidenceFloor } from './evidence/types'
import { evidenceSnapshot } from './evidence-snapshot'

export function mapEntry(slug: string) {
  const record = getCompoundRecord(slug)!
  const { name, pubchemCid, molecularFormula, molecularWeight } = record
  if (!('value' in pubchemCid && 'value' in molecularFormula && 'value' in molecularWeight)) throw new Error(slug)
  const status = approvalFilter(record.approvalStatus)
  return {
    floor: computeEvidenceFloor(catalogClaims({ slug }), isLoadBearing)?.floor,
    approval: status === 'unknown' ? 'US approval unresolved' : approvalFilters.find(([key]) => key === status)![1],
    approvalDate: 'asOf' in record.approvalStatus ? record.approvalStatus.asOf : undefined,
    name, slug, path: mapBase(slug), mass: molecularWeight.value, formula: molecularFormula.value,
    pmid: record.pmids.items[0]?.pmid, nct: record.trials.items[0]?.nctId,
    cid: pubchemCid.value, evidence: evidenceSnapshot(record),
  }
}

export function mapEntries() {
  return [...mapSlugs].map(mapEntry).sort((a, b) => a.name.localeCompare(b.name))
}
