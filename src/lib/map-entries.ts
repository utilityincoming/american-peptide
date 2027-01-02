import { approvalFilter, approvalFilters } from './catalog-discovery'
import { mapBase, mapSlugs } from './map-comparison'
import { getCompoundRecord } from './compound-records'
import { catalogClaims, isLoadBearing } from './evidence/from-catalog'
import { computeEvidenceFloor } from './evidence/types'
import { evidenceSnapshot } from './evidence-snapshot'
import type { PendingMapIdentity } from './map-summary'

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

// Monograph maps for compounds without a PubChem CID. They stay out of the
// atlas comparison set, where every record is checked against a deposit.
const pendingMaps = new Map([
  ['enicepatide', {
    substance: 518139746,
    drawnFrom: 'WHO Recommended INN List 95',
    drawnFromHref: 'https://cdn.who.int/media/docs/default-source/international-nonproprietary-names-(inn)/rl95.pdf#page=57',
  }],
])

export const hasPendingMap = (slug: string) => pendingMaps.has(slug)

export function pendingMapEntry(slug: string): PendingMapIdentity | undefined {
  const source = pendingMaps.get(slug)
  if (!source) return
  const { name, molecularFormula, molecularWeight } = getCompoundRecord(slug)!
  if (!('value' in molecularFormula && 'value' in molecularWeight)) throw new Error(slug)
  return { ...source, slug, name, cid: null, path: '/graphics/atlas/' + slug, formula: molecularFormula.value, mass: molecularWeight.value }
}

export function mapEntries() {
  return [...mapSlugs].map(mapEntry).sort((a, b) => a.name.localeCompare(b.name))
}
