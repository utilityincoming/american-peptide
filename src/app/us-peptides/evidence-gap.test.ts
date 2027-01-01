import { describe, expect, it } from 'vitest'
import { vendorsRanked, trustScore } from '@/lib/vendors'
import { reviewHistory } from './evidence-gap'

describe('Supplier review history', () => {
  const suppliers = vendorsRanked()
  const vendor = suppliers.find(v => v.id === 'paramount-peptides')!

  it('keeps the published totals independent of report review activity', () => {
    for (const supplier of suppliers) {
      const withoutReview = { ...supplier, sourceReview: undefined }
      expect(trustScore(withoutReview)).toBe(trustScore(supplier))
    }
  })

  it('keeps policy and lookup observations separate from dated supplier reviews', () => {
    expect(reviewHistory(vendor).map(e => e.date)).toEqual(['2026-12-31', '2026-12-31', '2026-12-18', '2026-12-16'])
    const updated = reviewHistory({ ...vendor, sourceReview: { ...vendor.sourceReview!, checkedAt: '2027-01-02' } })
    expect(updated[0].date).toBe('2027-01-02')
    expect(updated).toHaveLength(4)
    expect(reviewHistory({ ...vendor, id: 'no-history', sourceReview: undefined })).toEqual([])
  })
})
