import { describe, it, expect } from 'vitest'
import { PEPTIDES } from '@/lib/peptides'
import {
  clinicalSignals,
  hasClinicalSignal,
  hasHumanPkSource,
  resolvePrimaryResearchTier,
} from './from-catalog'
import { TIER_FIXTURES } from './tier-fixtures'

// resolvePrimaryResearchTier (Validation Tier Schema §7, #304). A clinical
// keyword promotes a monograph only when its own clause does not negate it.

function monographText(p: (typeof PEPTIDES)[number]): string {
  return [
    p.shortDescription,
    p.description,
    ...(p.background ?? []),
    ...(p.keyResearch ?? []),
    ...(p.faqs ?? []).map((f) => `${f.q} ${f.a}`),
  ].join(' ')
}

describe('negation-aware clinical signal', () => {
  it('has at least 40 fixtures, both outcomes covered', () => {
    expect(TIER_FIXTURES.length).toBeGreaterThanOrEqual(40)
    expect(TIER_FIXTURES.some(([, c]) => c)).toBe(true)
    expect(TIER_FIXTURES.some(([, c]) => !c)).toBe(true)
  })

  it.each(TIER_FIXTURES)('%s → clinical: %s', (phrase, clinical) => {
    expect(hasClinicalSignal(phrase)).toBe(clinical)
  })

  it('reports each signal with its own negation', () => {
    const s = clinicalSignals('No Phase 3 data yet. A Phase 2 trial read out.')
    expect(s.map((x) => [x.match, x.negated])).toEqual([
      ['Phase 3', true],
      ['Phase 2', false],
    ])
  })

  it('reads PK source notes the same way', () => {
    expect(hasHumanPkSource('Human Phase-I PK, healthy volunteers')).toBe(true)
    expect(hasHumanPkSource('Rat PK; no human data')).toBe(false)
    expect(hasHumanPkSource('FDA label')).toBe(true)
  })
})

describe('primary research tier resolver', () => {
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

  it('keeps compounds with negated and real signals clinical (#304)', () => {
    for (const slug of ['mazdutide', 'amycretin', 'petrelintide', 'eloralintide']) {
      expect(resolvePrimaryResearchTier({ slug }).tier, slug).toBe('clinical')
    }
  })

  it('keeps epitalon preclinical', () => {
    expect(resolvePrimaryResearchTier({ slug: 'epitalon' }).tier).toBe('preclinical')
  })
})
