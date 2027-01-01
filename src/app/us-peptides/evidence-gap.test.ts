import { describe, expect, it } from 'vitest'
import { vendorsRanked, trustScore } from '@/lib/vendors'
import { reviewHistory, testingCoverage } from './evidence-gap'

describe('Evidence gap', () => {
  const suppliers = vendorsRanked()
  const vendor = suppliers.find(v => v.id === 'paramount-peptides')!

  it('preserves published totals and keeps the policy points in the scenario', () => {
    expect(suppliers.map(v => [v.id, trustScore(v), trustScore(v) - testingCoverage(v).excluded])).toEqual([
      ['biolongevity-labs', 75, 30],
      ['paramount-peptides', 70, 40],
      ['absim-peptides', 40, 25],
    ])
  })

  it('requires both an opened certificate and criterion-specific support', () => {
    expect(testingCoverage(vendor).checks.map(c => c.status)).toEqual(['Claim only', 'Report-backed', 'Claim only'])
    const checked = { ...vendor, trust: { ...vendor.trust, reportBackedChecks: undefined } }
    const unchecked = { ...vendor, sourceReview: { ...vendor.sourceReview!, certificatesChecked: false } }
    const trust = { ...vendor.trust, reportBackedChecks: ['coaOnFile'] as const }
    expect(testingCoverage(checked).excluded).toBe(45)
    expect(testingCoverage({ ...unchecked, trust }).excluded).toBe(45)
    expect(testingCoverage({ ...checked, trust }).excluded).toBe(30)
    const missing = testingCoverage({ ...checked, trust: { ...trust, coaOnFile: false } })
    expect(missing.checks[1].status).toBe('Undocumented')
    expect(missing.excluded).toBe(30)
  })

  it('keeps policy and lookup observations separate from dated supplier reviews', () => {
    expect(reviewHistory(vendor).map(e => e.date)).toEqual(['2026-12-31', '2026-12-31', '2026-12-18', '2026-12-16'])
    const updated = reviewHistory({ ...vendor, sourceReview: { ...vendor.sourceReview!, checkedAt: '2027-01-02' } })
    expect(updated[0].date).toBe('2027-01-02')
    expect(updated).toHaveLength(4)
    expect(reviewHistory({ ...vendor, id: 'no-history', sourceReview: undefined })).toEqual([])
  })
})
