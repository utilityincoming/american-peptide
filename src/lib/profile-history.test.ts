import { expect, it } from 'vitest'
import { getPeptideBySlug } from './peptides'
import { getCompoundRecord } from './compound-records'
import { profileModified } from './profile-history'
import { COMPARISONS, curatedPairHref } from './comparisons'

it('keeps the correction separate from the historical retrieval and verification dates', () => {
  const record = getCompoundRecord('apitegromab')!
  expect(getPeptideBySlug(record.slug)?.aliases).toEqual(['SRK-015'])
  expect(record.trials.items.some(t => t.nctId === 'NCT07444294')).toBe(false)
  expect(record.trials.items.some(t => t.nctId === 'NCT06445075')).toBe(true)
  expect(profileModified({ slug: record.slug, lastVerified: '2026-12-10' })).toBe('2026-12-23')
  expect(profileModified({ slug: record.slug, lastVerified: '2027-01-01' })).toBe('2027-01-01')
})

it('routes every curated pair in either order and never invents guides for other selections', () => {
  for (const { aSlug, bSlug, slug } of COMPARISONS) {
    if (!aSlug || !bSlug) continue
    expect(curatedPairHref([aSlug, bSlug])).toBe('/compare/' + slug)
    expect(curatedPairHref([bSlug, aSlug])).toBe('/compare/' + slug)
  }
  expect(curatedPairHref(['semaglutide', 'tirzepatide', 'retatrutide'])).toBeUndefined()
  expect(curatedPairHref(['glutathione', 'ghk-cu'])).toBeUndefined()
})
