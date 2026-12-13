import { expect, it } from 'vitest'
import { atlasSlugs } from '@/lib/atlas-figures'
import { comparisonHref, parseComparisonIds } from '@/lib/comparison-ids'
import { illustratedPair } from './AtlasComparison'

it('preserves both orders of every illustrated pair in shareable catalog links', () => {
  for (const left of atlasSlugs) {
    for (const right of atlasSlugs) {
      if (left === right) continue
      const ids = [left, right]
      const url = new URL(comparisonHref(ids), 'https://americanpeptide.com')
      const pair = illustratedPair(parseComparisonIds(url.searchParams.get('ids')!))
      expect(pair?.map(entry => entry.slug)).toEqual(ids)
    }
  }
})

it('leaves mixed, incomplete and larger comparisons on the existing layout', () => {
  expect(illustratedPair(['bpc-157', 'semaglutide'])).toBeNull()
  expect(illustratedPair(['bpc-157'])).toBeNull()
  expect(illustratedPair(['bpc-157', 'bpc-157'])).toBeNull()
  expect(illustratedPair(['bpc-157', 'tb-500', 'ghk-cu'])).toBeNull()
})
