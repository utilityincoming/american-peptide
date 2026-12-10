// The asOf gate. A dated field (one that carries a value and an asOf) fails CI
// once today passes its reviewBy, unless it is listed in
// data/compounds/stale-baseline.json. The baseline may only shrink: anything
// stale that is NOT in it fails, and nothing may be added to it to get green
// except by the explicit seeding recorded in the file.

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { COMPOUND_RECORDS } from './compound-records'
import { CompoundRecord, staleFields, datedFields, addDays, FRESHNESS_WINDOW_DAYS } from './compound-record'

const baseline = JSON.parse(readFileSync(join(process.cwd(), 'data/compounds/stale-baseline.json'), 'utf8')) as {
  seededOn: string
  stale: string[]
}
const today = new Date().toISOString().slice(0, 10)
const records = [...COMPOUND_RECORDS.values()]

describe('asOf freshness gate', () => {
  it('every stale dated field is in the seeded baseline (actualStale ⊆ baseline)', () => {
    const stale = records.flatMap((r) => staleFields(r, today)).map((f) => f.key)
    const allowed = new Set(baseline.stale)
    expect(stale.filter((k) => !allowed.has(k)), `stale on ${today}, not in stale-baseline.json`).toEqual([])
  })

  it('uses per-field windows: 365 days for approval, 60 for compounding', () => {
    expect(FRESHNESS_WINDOW_DAYS.approvalStatus).toBe(365)
    expect(FRESHNESS_WINDOW_DAYS.compoundingStatus).toBe(60)
    for (const r of records)
      for (const f of datedFields(r)) {
        const window = f.field === 'approvalStatus' ? 365 : f.field === 'compoundingStatus' ? 60 : 90
        expect(f.reviewBy <= addDays(f.asOf, window), f.key).toBe(true)
      }
  })

  it('does not fire on an unavailable field (it has no asOf)', () => {
    const r = CompoundRecord.parse({
      ...COMPOUND_RECORDS.get('retatrutide'),
      compoundingStatus: { unavailable: true, reason: 'Not reviewed.' },
      approvalStatus: { unavailable: true, reason: 'Not reviewed.' },
    })
    expect(datedFields(r)).toEqual([])
    expect(staleFields(r, '2099-01-01')).toEqual([])
  })

  it('fires on a dated field past reviewBy', () => {
    const r = COMPOUND_RECORDS.get('semaglutide')!
    expect(staleFields(r, '2099-01-01').map((f) => f.field).sort()).toEqual(['approvalStatus', 'compoundingStatus'])
  })
})

// Computed molecular weights must reproduce from the formula they cite.
const AW: Record<string, number> = { C: 12.011, H: 1.008, N: 14.007, O: 15.999, S: 32.06, Cu: 63.546 }
function averageMass(formula: string): number {
  let m = 0
  for (const [, el, n] of formula.replace(/[+-]$/, '').matchAll(/([A-Z][a-z]?)(\d*)/g)) m += AW[el] * Number(n || 1)
  return Math.round(m * 100) / 100
}

describe('canonical record provenance', () => {
  it('every computed molecular weight equals the average mass of the record formula', () => {
    for (const r of records) {
      const mw = r.molecularWeight
      const mf = r.molecularFormula
      if ('unavailable' in mw || 'unavailable' in mf || !mw.source.startsWith('computed:')) continue
      expect(mw.value, r.slug).toBe(averageMass(mf.value))
    }
  })

  it('every sourced field names a source', () => {
    for (const r of records)
      for (const [k, v] of Object.entries(r))
        if (v && typeof v === 'object' && 'value' in v) expect((v as { source?: string }).source, `${r.slug}.${k}`).toBeTruthy()
  })
})
