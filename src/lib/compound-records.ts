// The canonical compound records, data/compounds/{slug}.json, parsed once
// against the CompoundRecord schema. A malformed file fails the import (and so
// the build and every test), never a page at request time.
//
// Adding a compound: run `npm run seed:compounds -- --only=<slug>`, which writes
// the JSON and regenerates compound-index.generated.ts. compound-parity.test.ts
// fails if a catalog slug or a file on disk is missing from this map.

import { CompoundRecord, assertCanonical, isUnavailable } from './compound-record'
import { RAW_COMPOUND_RECORDS } from './compound-index.generated'

export const COMPOUND_RECORDS: ReadonlyMap<string, CompoundRecord> = new Map(
  Object.entries(RAW_COMPOUND_RECORDS).map(([slug, raw]) => {
    const record = CompoundRecord.parse(raw)
    if (record.slug !== slug) throw new Error(`data/compounds/${slug}.json declares slug '${record.slug}'`)
    assertCanonical(record)
    return [slug, record]
  }),
)

export function getCompoundRecord(slug: string): CompoundRecord | undefined {
  return COMPOUND_RECORDS.get(slug)
}

export function acylationSite(slug?: string) {
  const sequence = slug && getCompoundRecord(slug)?.sequence
  const site = sequence && !isUnavailable(sequence) &&
    sequence.modifications?.residues?.find(item => typeof item !== 'string')
  if (!site || !sequence || isUnavailable(sequence) || sequence.value[site.local - 1] !== 'K') {
    throw new Error('Missing or invalid lysine position for ' + slug)
  }
  return site
}
