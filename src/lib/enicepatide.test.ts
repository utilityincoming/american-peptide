import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { arms, efficacyDifference, evidenceCards, placebo, questions } from './enicepatide'
import { catalogVerification } from './catalog-verification'
import { getCompoundRecord } from './compound-records'
import { catalogClaims, isLoadBearing } from './evidence/from-catalog'
import { computeEvidenceFloor } from './evidence'
import { hasPendingMap, pendingMapEntry } from './map-entries'
import { mapSlugs } from './map-comparison'
import { getPeptideBySlug } from './peptides'
import { peptideMarkdown } from './llms'
import enicepatide from '../../data/compounds/enicepatide.json'
import tirzepatide from '../../data/compounds/tirzepatide.json'

const peptide = getPeptideBySlug('enicepatide')!

describe('enicepatide', () => {
  it('withholds PubChem verification while no CID exists', () => {
    expect(peptide.pubchemCid).toBeUndefined()
    expect(catalogVerification(peptide)).toBeUndefined()
    expect(getCompoundRecord('enicepatide')!.pubchemCid).toHaveProperty('unavailable', true)
    expect(hasPendingMap('enicepatide')).toBe(true)
    expect(mapSlugs.has('enicepatide')).toBe(false)
    expect(pendingMapEntry('enicepatide')).toMatchObject({ cid: null, substance: 518139746 })
  })

  it('draws every heavy atom in the WHO formula', () => {
    const lines = readFileSync('data/structures/enicepatide.sdf', 'utf8').split('\n')
    const atoms = Number(lines[3].slice(0, 3))
    const counts: Record<string, number> = {}
    for (const line of lines.slice(4, 4 + atoms)) {
      const symbol = line.slice(31, 34).trim()
      counts[symbol] = (counts[symbol] ?? 0) + 1
    }
    expect(counts).toMatchObject({ C: 226, F: 1, N: 48, O: 67 })
  })

  it('shares residues 2–38 with tirzepatide 3–39', () => {
    expect(enicepatide.sequence.value).toHaveLength(38)
    expect(enicepatide.sequence.value.slice(1)).toBe(tirzepatide.sequence.value.slice(2))
  })

  it('rests on clinical evidence with no supplier or community claim', () => {
    const claims = catalogClaims(peptide)
    expect(computeEvidenceFloor(claims, isLoadBearing)?.floor).toBe('clinical')
    expect(new Set(claims.map(c => c.tier))).toEqual(new Set(['reference', 'clinical']))
  })

  it('keeps the trial arithmetic consistent', () => {
    expect(arms[4].efficacy - placebo.efficacy).toBeCloseTo(efficacyDifference.diff)
    for (const { normoglycemia: { n, of, percent } } of [placebo, ...arms]) expect(n / of * 100).toBeCloseTo(percent, 1)
    for (const { regimen } of arms) {
      expect(regimen!.ci[0]).toBeLessThan(regimen!.diff)
      expect(regimen!.ci[1]).toBeGreaterThan(regimen!.diff)
    }
  })

  it('names a source and format for every finding and answer', () => {
    expect(questions).toHaveLength(12)
    for (const item of questions) expect(item.basis && item.sources.length, item.q).toBeTruthy()
    for (const card of evidenceCards) expect(card.format && card.limit && card.sources.length, card.id).toBeTruthy()
  })

  it('carries the answer sources into the Markdown twin', () => {
    const md = peptideMarkdown(peptide)
    expect(md).toContain('Evidence: Clinical (congress poster, no journal publication)')
    expect(md).toContain('| PubChem CID | None (CID pending)')
    expect(md).toContain('SID 518139746')
    expect(md).toContain('WHO Recommended INN List 95')
  })

  it('says the registered head-to-heads are type 2 diabetes trials', () => {
    const compare = questions.find(item => item.q.includes('tirzepatide'))
    expect(compare?.a).toContain('type 2 diabetes')
    expect(compare?.a).toContain('HbA1c')
    expect(compare?.a).toContain('will not rank the obesity poster')
  })
})
