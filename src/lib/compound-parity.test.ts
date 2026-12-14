import { describe, it, expect, vi } from 'vitest'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { COMPOUND_RECORDS, getCompoundRecord } from './compound-records'
import { presentCompound, compoundEntityInput, UNAVAILABLE_TEXT, type CompoundView } from './compound-presenter'
import { molecularEntityJsonLd } from './schema'
import { isUnavailable } from './compound-record'
import { getPeptideBySlug, LISTED_PEPTIDES } from './peptides'
import { discoveryRecord } from './discovery-record'
import { mapEntries } from './map-entries'
import { monographEvidenceSummary } from './evidence/from-catalog'
import { serializePeptide } from './catalog-api'
import { regulatoryFor } from './regulatory-503a'
import { getPubchemVerification } from './verification'
import { introductions } from '@/app/catalog/[slug]/AtlanticHero'
import { ALL_SLUGS } from './compound-fixtures'

// The .md route also appends live "Latest research"; keep the suite offline.
vi.mock('@/lib/freshness', () => ({
  getLatestResearch: async () => ({ query: '', trials: [], articles: [], fetchedAt: '2026-12-10T00:00:00.000Z' }),
}))
const { GET: mdGET } = await import('@/app/md/catalog/[slug]/route')

const viewOf = (slug: string): CompoundView => presentCompound(getCompoundRecord(slug)!)

describe('monograph sources', () => {
  it.each([...introductions.keys()])(
    'links the %s introduction to a study saved for that compound',
    slug => {
      const { items } = getCompoundRecord(slug)!.pmids
      const { pmid } = introductions.get(slug)!
      const paper = items.find(item => item.pmid === pmid)
      // Pivotal incretin trials are cited directly in the monograph text.
      if (!paper && ['semaglutide', 'tirzepatide', 'retatrutide'].includes(slug)) {
        const { background = [], keyResearch = [] } = getPeptideBySlug(slug)!
        expect([...background, ...keyResearch].join(' ')).toMatch(new RegExp('PMID ' + pmid + '\\b'))
        return
      }
      expect(paper?.title).toBeTruthy()
      expect(paper?.year).toMatch(/^\d{4}$/)
    },
  )

  it.each(['b7-33', 'cortagen', 'pe-22-28', 'pnc-27'])(
    'traces %s formula and mass to the same verified CID',
    slug => {
      const { cid, molecularFormula, molecularWeight } = getPubchemVerification(slug)!
      const source = `pubchem:${cid}`
      expect(getCompoundRecord(slug)).toMatchObject({
        pubchemCid: { value: cid, source },
        molecularFormula: { value: molecularFormula, source },
        molecularWeight: { value: molecularWeight, source },
      })
    },
  )
})

describe('record coverage', () => {
  it('every data/compounds/*.json file is registered in COMPOUND_RECORDS', () => {
    const dir = join(process.cwd(), 'data/compounds')
    const onDisk = readdirSync(dir)
      .filter((f) => f.endsWith('.json') && f !== 'stale-baseline.json')
      .map((f) => f.replace(/\.json$/, ''))
    expect(onDisk.sort()).toEqual([...COMPOUND_RECORDS.keys()].sort())
  })

  it(`every one of the ${ALL_SLUGS.length} catalog slugs has a canonical record (no adapter fallback remains)`, () => {
    expect(ALL_SLUGS.filter((s) => !COMPOUND_RECORDS.has(s))).toEqual([])
    expect([...COMPOUND_RECORDS.keys()].filter((s) => !ALL_SLUGS.includes(s))).toEqual([])
  })
})

// The calculators, the catalog API and the search index still read identity
// fields from src/lib/peptides.ts. The page, the .md twin and JSON-LD read the
// record. This holds the two to the same values, so a correction made in one
// place fails CI until it is made in the other.
describe('peptides.ts ↔ data/compounds drift guard', () => {
  const val = (f: unknown) => (isUnavailable(f) ? undefined : (f as { value: unknown } | undefined)?.value)
  for (const slug of ALL_SLUGS) {
    it(slug, () => {
      const p = getPeptideBySlug(slug)!
      const r = getCompoundRecord(slug)!
      expect(val(r.molecularFormula), 'molecularFormula').toBe(p.molecularFormula)
      expect(val(r.molecularWeight), 'molecularWeight').toBe(p.molecularWeight)
      expect(val(r.cas), 'cas').toBe(p.cas)
      expect(val(r.pubchemCid), 'pubchemCid').toBe(p.pubchemCid)
      expect(val(r.uniprotId), 'uniprotId').toBe(p.uniprotId)
      expect(val(r.sequence), 'sequence').toBe(p.sequence?.trim().match(/^[A-Z]+(?=\s|\(|$)/)?.[0])
      // fdaApproved means an approved product is on the market; approved-then-discontinued is false.
      if (p.researchReference) {
        expect(p.unlisted).toBe(true)
        expect(p.fdaApproved).toBeUndefined()
        expect(serializePeptide(p).fdaStatus).toBe('unresolved')
        expect(isUnavailable(r.approvalStatus)).toBe(true)
      } else if (p.fdaApproved) expect(val(r.approvalStatus), 'approvalStatus').toBe('fda-approved')
      else expect(['not-approved', 'approved-discontinued'], 'approvalStatus').toContain(val(r.approvalStatus))
      const reg = regulatoryFor(slug)
      expect(val(r.compoundingStatus), 'compoundingStatus').toBe(reg?.status)
      if (reg) expect(r.compoundingStatus).toMatchObject({ source: reg.source.url, detail: reg.detail })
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
      const record = getCompoundRecord(slug)!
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

      for (const t of record.trials.items) expect(md).toContain(`[${t.nctId}](https://clinicaltrials.gov/study/${t.nctId})`)
      for (const a of record.pmids.items) expect(md).toContain(`PMID [${a.pmid}](https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/)`)
      expect(md).toContain(`Canonical: https://americanpeptide.com/catalog/${slug}\n`)
      expect(md).toContain('License: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)')
      expect(md).toContain('Commercial Status: Reference only — AmericanPeptide.com does not sell peptides; outbound vendor links may be affiliate links.')
    })
  }
})

it('keeps saved PubMed citations consistent across compounds and retrieval snapshots', () => {
  // Sources may abbreviate the journal differently. Compare publication identity.
  const papers = new Map<string, string>()
  for (const { slug, pmids } of COMPOUND_RECORDS.values()) {
    expect(new Set(pmids.items.map(item => item.pmid)).size, slug).toBe(pmids.items.length)
    for (const { pmid, title, year, retrieved } of pmids.items) {
      const identity = year + ' ' + title.trim()
      expect(retrieved, slug + ' PMID ' + pmid).toBe(pmids.retrieved)
      if (papers.has(pmid)) expect(identity, slug + ' PMID ' + pmid).toBe(papers.get(pmid))
      papers.set(pmid, identity)
    }
  }
})

it('uses the monograph evidence floor across discovery and the molecular atlas', () => {
  const cards = LISTED_PEPTIDES.map(p => ({ slug: p.slug, floor: discoveryRecord(p).floor }))
  for (const { slug, floor } of [...cards, ...mapEntries()]) {
    expect(['clinical', 'preclinical'], slug).toContain(floor)
    expect(floor, slug).toBe(monographEvidenceSummary({ slug }).primaryFloor?.floor)
  }
})
