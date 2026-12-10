// The canonical compound records, data/compounds/{slug}.json, parsed once
// against the CompoundRecord schema. A malformed file fails the import (and so
// the build and every test), never a page at request time.
//
// Adding a compound: drop data/compounds/{slug}.json and add it to RAW below.
// compound-parity.test.ts fails if a file on disk is missing from this map.

import { CompoundRecord, assertCanonical } from './compound-record'
import semaglutide from '../../data/compounds/semaglutide.json'
import tirzepatide from '../../data/compounds/tirzepatide.json'
import retatrutide from '../../data/compounds/retatrutide.json'
import bpc157 from '../../data/compounds/bpc-157.json'
import ghkCu from '../../data/compounds/ghk-cu.json'
import motsC from '../../data/compounds/mots-c.json'
import epitalon from '../../data/compounds/epitalon.json'

const RAW: Record<string, unknown> = {
  semaglutide,
  tirzepatide,
  retatrutide,
  'bpc-157': bpc157,
  'ghk-cu': ghkCu,
  'mots-c': motsC,
  epitalon,
}

export const COMPOUND_RECORDS: ReadonlyMap<string, CompoundRecord> = new Map(
  Object.entries(RAW).map(([slug, raw]) => {
    const record = CompoundRecord.parse(raw)
    if (record.slug !== slug) throw new Error(`data/compounds/${slug}.json declares slug '${record.slug}'`)
    assertCanonical(record)
    return [slug, record]
  }),
)
