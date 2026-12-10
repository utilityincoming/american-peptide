// TODO(rollout): delete this file once every catalog slug has a
// data/compounds/{slug}.json record.
//
// The legacy adapter. It is the ONLY place that reads src/lib/peptides.ts (and
// the 503A table) to build presenter input, so the page, the .md twin and the
// JSON-LD all have one path: record → presentCompound(). Slugs with a canonical
// JSON record never come through here (compound-source.ts routes them first).
//
// It never invents provenance. Values it passes on cite the legacy catalog,
// which has no per-field sources, and it emits no asOf, so the page says these
// slugs are not yet verified instead of showing a freshness date.
//
// Drift guard: compound-parity.test.ts runs this adapter over the seeded slugs
// and requires its presented spec values to be byte-equal to the canonical
// record's. If the two disagree, fix the legacy data (or the record, with a
// source). Never loosen the test.

import { getPeptideBySlug, PEPTIDES, type Peptide } from './peptides'
import { regulatoryFor } from './regulatory-503a'
import type { CompoundRecord, Unavailable } from './compound-record'

const LEGACY = 'repo:src/lib/peptides.ts'
const missing = (what: string): Unavailable => ({
  unavailable: true,
  reason: `No ${what} on file in the legacy catalog; this compound has not been migrated to a sourced record yet.`,
})

/** Leading one-letter run of a legacy sequence string ("HAEG… (Aib8 as Ala…)" → "HAEG…"). */
function legacySequence(raw: string | undefined): string | null {
  const m = raw?.trim().match(/^[A-Z]+(?=\s|\(|$)/)
  return m ? m[0] : null
}

export function adapterRecord(p: Peptide): CompoundRecord {
  const reg = regulatoryFor(p.slug)
  const seq = legacySequence(p.sequence)
  return {
    slug: p.slug,
    name: p.name,
    molecularFormula: p.molecularFormula ? { value: p.molecularFormula, source: LEGACY } : missing('molecular formula'),
    molecularWeight: p.molecularWeight ? { value: p.molecularWeight, unit: 'g/mol', source: LEGACY } : missing('molecular weight'),
    cas: p.cas ? { value: p.cas, source: LEGACY } : missing('CAS registry number'),
    pubchemCid: p.pubchemCid ? { value: p.pubchemCid, source: `pubchem:${p.pubchemCid}` } : missing('PubChem CID'),
    ...(p.uniprotId ? { uniprotId: { value: p.uniprotId, source: `uniprot:${p.uniprotId}` } } : {}),
    sequence: seq ? { value: seq, source: LEGACY } : missing('residue sequence'),
    approvalStatus: { value: p.fdaApproved ? 'fda-approved' : 'not-approved', source: LEGACY },
    compoundingStatus: reg
      ? { value: reg.status, detail: reg.detail, ...(reg.since ? { since: reg.since } : {}), source: reg.source.url }
      : missing('503A compounding review'),
  }
}

export function adapterRecordFor(slug: string): CompoundRecord | undefined {
  const p = getPeptideBySlug(slug)
  return p ? adapterRecord(p) : undefined
}

export const LEGACY_SLUGS: readonly string[] = PEPTIDES.map((p) => p.slug)
