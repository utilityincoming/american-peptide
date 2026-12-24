import { describe, expect, it } from 'vitest'
import {
  CHANGELOG,
  PEPTIDE_RULES,
  STATE_RULES,
  matchesDirectoryFilter,
  resolveStatus,
  searchCatalog,
  verdictSummary,
} from './peptide-status'

describe('peptide status dataset', () => {
  it('covers all 50 states and the requested lookup peptides', () => {
    expect(STATE_RULES).toHaveLength(50)
    expect(new Set(STATE_RULES.map((s) => s.code)).size).toBe(50)
    for (const id of [
      'bpc-157-acetate',
      'tb-500-acetate',
      'semax-free-base',
      'mots-c-acetate',
      'kpv-acetate',
      'epitalon-acetate',
      'ghk-cu-topical',
      'ghk-cu-injectable',
      'semaglutide-approved',
      'semaglutide-compounded',
      'tirzepatide-approved',
      'tesamorelin',
    ]) {
      expect(PEPTIDE_RULES.some((p) => p.id === id)).toBe(true)
    }
  })

  it('keeps rich rules on the named key states', () => {
    for (const code of ['CA', 'TX', 'FL', 'NY', 'KY', 'AL', 'OH']) {
      const state = STATE_RULES.find((s) => s.code === code)
      expect(state?.licensingNotes.length).toBeGreaterThan(1)
      expect(state?.boardActions.length).toBeGreaterThan(0)
    }
  })
})

describe('resolveStatus', () => {
  it('returns a conditional 503A verdict for an HHS-policy peptide in a baseline state', () => {
    const verdict = resolveStatus('bpc-157-acetate', 'WY')
    expect(verdict?.tone).toBe('conditional')
    expect(verdict?.badge).toBe('Conditional (503A Only)')
    expect(verdict?.what).toMatch(/HHS/i)
    expect(verdict?.why).toMatch(/Appendix B/)
    expect(verdict?.what).not.toEqual(verdict?.why)
    expect(verdict?.who).toMatch(/patient-specific prescription/i)
  })

  it('applies the Kentucky board override to HHS-policy peptides', () => {
    const verdict = resolveStatus('tb-500-acetate', 'ky')
    expect(verdict?.tone).toBe('restricted')
    expect(verdict?.badge).toBe('State Board Restricted')
    expect(verdict?.where).toMatch(/Kentucky Board of Pharmacy/)
  })

  it('keeps FDA-approved products permitted even in strict sterile states', () => {
    const verdict = resolveStatus('tesamorelin', 'CA')
    expect(verdict?.tone).toBe('permitted')
    expect(verdict?.badge).toBe('FDA Approved')
    expect(verdict?.where).toMatch(/nonresident sterile compounding license/)
  })

  it('restricts compounded GLP-1 copies and injectable GHK-Cu', () => {
    expect(resolveStatus('semaglutide-compounded', 'TX')?.tone).toBe('restricted')
    expect(resolveStatus('ghk-cu-injectable', 'OH')?.tone).toBe('restricted')
    expect(resolveStatus('ghk-cu-topical', 'OH')?.tone).toBe('conditional')
  })

  it('marks Alabama RUO vials as state-board restricted', () => {
    const verdict = resolveStatus('ruo-research-vial', 'AL')
    expect(verdict?.tone).toBe('restricted')
    expect(verdict?.badge).toBe('State Board Restricted')
  })

  it('returns null for unknown ids', () => {
    expect(resolveStatus('missing', 'CA')).toBeNull()
    expect(resolveStatus('tesamorelin', 'ZZ')).toBeNull()
  })

  it('builds a copyable summary with the disclaimer', () => {
    const verdict = resolveStatus('semax-free-base', 'FL')
    expect(verdict).not.toBeNull()
    const text = verdictSummary(verdict!)
    expect(text).toContain('Semax (Free Base - Intranasal)')
    expect(text).toContain('Florida')
    expect(text).toContain('not legal or medical advice')
  })
})

describe('directory and search helpers', () => {
  it('filters the directory by federal pathway', () => {
    const approved = PEPTIDE_RULES.filter((p) => matchesDirectoryFilter(p, 'fda-approved'))
    expect(approved.every((p) => p.federalStatus === 'fda-approved')).toBe(true)
    const hhs = PEPTIDE_RULES.filter((p) => matchesDirectoryFilter(p, 'hhs-oct-2026'))
    expect(hhs).toHaveLength(6)
    const restricted = PEPTIDE_RULES.filter((p) => matchesDirectoryFilter(p, 'restricted'))
    expect(restricted.some((p) => p.id === 'tirzepatide-compounded')).toBe(true)
  })

  it('searches peptides, states, and changelog events', () => {
    const hits = searchCatalog('kentucky')
    expect(hits.states.some((s) => s.code === 'KY')).toBe(true)
    expect(hits.events.some((e) => e.id === 'ky-nov-2026')).toBe(true)
    expect(searchCatalog('semax').peptides.some((p) => p.id === 'semax-free-base')).toBe(true)
  })

  it('records federal, state, and carrier changelog scopes', () => {
    expect(CHANGELOG.some((e) => e.scope === 'federal')).toBe(true)
    expect(CHANGELOG.some((e) => e.scope === 'state-board')).toBe(true)
    expect(CHANGELOG.some((e) => e.scope === 'carrier')).toBe(true)
  })
})
