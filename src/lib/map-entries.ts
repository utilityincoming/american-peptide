import { mapBase, mapSlugs } from './map-comparison'
import { getCompoundRecord } from './compound-records'
import { evidenceSnapshot } from './evidence-snapshot'

export function mapEntry(slug: string) {
  const record = getCompoundRecord(slug)!
  const { name, pubchemCid, molecularFormula, molecularWeight } = record
  if (!('value' in pubchemCid && 'value' in molecularFormula && 'value' in molecularWeight)) throw new Error(slug)
  return {
    name, slug, path: mapBase(slug), mass: molecularWeight.value, formula: molecularFormula.value,
    pmid: record.pmids.items[0]?.pmid, nct: record.trials.items[0]?.nctId,
    cid: pubchemCid.value, evidence: evidenceSnapshot(record),
  }
}

export function mapEntries() {
  return [...mapSlugs].map(mapEntry).sort((a, b) => a.name.localeCompare(b.name))
}
