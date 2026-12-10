import { describe, it, expect, vi } from 'vitest'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { getCompoundRecord, ADAPTER_SLUGS } from './compound-source'
import { adapterRecordFor } from './compound-adapter'
import { COMPOUND_RECORDS } from './compound-records'
import { presentCompound, compoundEntityInput, UNAVAILABLE_TEXT, type CompoundView } from './compound-presenter'
import { molecularEntityJsonLd } from './schema'
import { isUnavailable } from './compound-record'
import { ALL_SLUGS, SEEDED_SLUGS } from './compound-fixtures'

// The .md route also appends live "Latest research"; keep the suite offline.
vi.mock('@/lib/freshness', () => ({
  getLatestResearch: async () => ({ query: '', trials: [], articles: [], fetchedAt: '2026-12-10T00:00:00.000Z' }),
}))
const { GET: mdGET } = await import('@/app/md/catalog/[slug]/route')

const viewOf = (slug: string): CompoundView => {
  const found = getCompoundRecord(slug)!
  return presentCompound(found.record, found.origin)
}

describe('record routing', () => {
  it('every data/compounds/*.json file is registered in COMPOUND_RECORDS', () => {
    const dir = join(process.cwd(), 'data/compounds')
    const onDisk = readdirSync(dir)
      .filter((f) => f.endsWith('.json') && f !== 'stale-baseline.json')
      .map((f) => f.replace(/\.json$/, ''))
    expect(onDisk.sort()).toEqual([...COMPOUND_RECORDS.keys()].sort())
  })

  it('a slug with a JSON record goes through the canonical record, never the adapter', () => {
    for (const slug of SEEDED_SLUGS) {
      const found = getCompoundRecord(slug)!
      expect(found.origin).toBe('canonical')
      expect(found.record).toBe(COMPOUND_RECORDS.get(slug))
    }
  })

  it(`${ADAPTER_SLUGS.length} of ${ALL_SLUGS.length} catalog slugs are still on the legacy adapter (TODO(rollout))`, () => {
    expect(ADAPTER_SLUGS.length).toBe(ALL_SLUGS.length - SEEDED_SLUGS.length)
    for (const slug of ADAPTER_SLUGS) expect(getCompoundRecord(slug)!.origin).toBe('adapter')
  })
})

describe('adapter ↔ canonical parity (seeded slugs)', () => {
  // The fields both paths can express, as every surface prints them. Provenance
  // (sources, notes, dates, termini) exists only on the canonical side.
  const projection = (v: CompoundView) =>
    v.spec
      .filter((r) => ['molecularFormula', 'molecularWeight', 'cas', 'pubchemCid', 'uniprotId', 'sequence', 'approvalStatus', 'compoundingStatus'].includes(r.key))
      .map((r) => `${r.label}\t${r.key === 'approvalStatus' ? r.display.split(' (')[0] : r.display}`)
      .join('\n')

  for (const slug of SEEDED_SLUGS) {
    it(`${slug}: legacy catalog presents byte-equal spec values`, () => {
      const canonical = presentCompound(COMPOUND_RECORDS.get(slug)!, 'canonical')
      const legacy = presentCompound(adapterRecordFor(slug)!, 'adapter')
      expect(projection(legacy)).toBe(projection(canonical))
    })
  }
})

describe('JSON ↔ .md ↔ JSON-LD byte identity (all slugs, over the .md HTTP handler)', () => {
  const IDS = [
    { key: 'molecularFormula', label: 'Molecular formula', ld: (e: Record<string, unknown>) => e.molecularFormula },
    { key: 'molecularWeight', label: 'Molecular weight', ld: (e: Record<string, unknown>) => (e.molecularWeight as { value?: number } | undefined)?.value },
    { key: 'cas', label: 'CAS number', ld: (e: Record<string, unknown>) => idOf(e, 'CAS') },
    { key: 'pubchemCid', label: 'PubChem CID', ld: (e: Record<string, unknown>) => idOf(e, 'PubChem CID') },
  ] as const
  function idOf(e: Record<string, unknown>, prop: string) {
    return (e.identifier as { propertyID: string; value: string }[] | undefined)?.find((i) => i.propertyID === prop)?.value
  }
  function mdCell(md: string, label: string): string | undefined {
    const line = md.split('\n').find((l) => l.startsWith(`| ${label} | `))
    if (!line) return undefined
    return line.split(' | ')[1].replace(/ \[\^\d+\]$/, '').replace(/^\[(.*)\]\(.*\)$/, '$1')
  }

  for (const slug of ALL_SLUGS) {
    it(slug, async () => {
      const res = await mdGET(new NextRequest(`https://americanpeptide.com/catalog/${slug}.md`), { params: Promise.resolve({ slug }) })
      expect(res.status).toBe(200)
      expect(res.headers.get('link')).toContain(`<https://americanpeptide.com/catalog/${slug}>; rel="canonical"`)
      const md = await res.text()
      const { record } = getCompoundRecord(slug)!
      const ld = molecularEntityJsonLd(compoundEntityInput(viewOf(slug))) as Record<string, unknown>

      for (const f of IDS) {
        const field = record[f.key]
        const cell = mdCell(md, f.label)
        if (isUnavailable(field)) {
          expect(cell, `${slug}.${f.key} md`).toBe(UNAVAILABLE_TEXT)
          expect(f.ld(ld), `${slug}.${f.key} JSON-LD`).toBeUndefined()
          continue
        }
        const json = String(field.value)
        expect(cell, `${slug}.${f.key} md`).toBe(f.key === 'molecularWeight' ? `${json} g/mol` : json)
        expect(String(f.ld(ld)), `${slug}.${f.key} JSON-LD`).toBe(json)
      }

      const seq = record.sequence
      if (isUnavailable(seq)) expect(md).not.toContain('## Sequence')
      else expect(md).toContain(['```text', seq.value, '```'].join('\n'))

      for (const t of record.trials?.items ?? []) expect(md).toContain(`[${t.nctId}](https://clinicaltrials.gov/study/${t.nctId})`)
      for (const a of record.pmids?.items ?? []) expect(md).toContain(`PMID [${a.pmid}](https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/)`)
      expect(md).toContain(`Canonical: https://americanpeptide.com/catalog/${slug}\n`)
      expect(md).toContain('License: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)')
      expect(md).toContain('Commercial Status: Reference only — AmericanPeptide.com does not sell peptides; outbound vendor links may be affiliate links.')
    })
  }
})
