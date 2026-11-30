import { describe, it, expect } from 'vitest'
import { PEPTIDES } from '@/lib/peptides'
import { HUMAN_CLINICAL_SIGNAL_RE, resolvePrimaryResearchTier } from './from-catalog'

// Regression guard for resolvePrimaryResearchTier (Validation Tier Schema §7).
//
// The resolver promotes a monograph to `clinical` on keyword matches and does
// not understand negation: "was not a randomized controlled trial" counts as a
// clinical signal. This test fails when a non-FDA-approved monograph is
// `clinical` only through negated matches, so copy like that cannot silently
// render a compound above the tier its citations support.

const NEGATION_BEFORE =
  /\b(no|not|never|without|lack(s|ing)?|absence\s+of|none|nor|neither)\b[^.;]{0,60}$/i

function monographText(p: (typeof PEPTIDES)[number]): string {
  return [
    p.shortDescription,
    p.description,
    ...(p.background ?? []),
    ...(p.keyResearch ?? []),
    ...(p.faqs ?? []).map((f) => `${f.q} ${f.a}`),
  ].join(' ')
}

function clinicalSignals(text: string): { match: string; negated: boolean }[] {
  const re = new RegExp(HUMAN_CLINICAL_SIGNAL_RE.source, 'gi')
  return [...text.matchAll(re)].map((m) => ({
    match: m[0],
    negated: NEGATION_BEFORE.test(text.slice(Math.max(0, (m.index ?? 0) - 70), m.index)),
  }))
}

describe('primary research tier resolver', () => {
  it('detects a negated clinical phrase (self-check of the guard)', () => {
    const [s] = clinicalSignals('The report was not a randomized controlled trial.')
    expect(s).toEqual({ match: 'randomized controlled trial', negated: true })
  })

  it('never promotes a monograph to clinical through negated phrases alone', () => {
    const offenders = PEPTIDES.filter((p) => !p.fdaApproved)
      .filter((p) => resolvePrimaryResearchTier(p).tier === 'clinical')
      .filter((p) => {
        const signals = clinicalSignals(monographText(p))
        return signals.length > 0 && signals.every((s) => s.negated)
      })
      .map((p) => p.slug)
    expect(offenders).toEqual([])
  })

  it('keeps epitalon preclinical', () => {
    expect(resolvePrimaryResearchTier({ slug: 'epitalon' }).tier).toBe('preclinical')
  })
})
