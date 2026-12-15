import { expect, it } from 'vitest'
import { catalogEntryHref, catalogReturnHref } from './catalog-return'

it('round trips compound filters, including reserved characters in queries', () => {
  const entry = new URL(catalogEntryHref('bpc-157', '?q=A%2BB+%26+C&maxDa=2000&exact=1&floor=preclinical&study=animal&utm_source=example'), 'https://example.org')
  expect(catalogReturnHref('bpc-157', entry.search)).toBe('/catalog?q=A%2BB+%26+C&maxDa=2000&exact=1&floor=preclinical&study=animal#result-bpc-157')
})

it('keeps return navigation internal and distinguishes unfiltered browsing from direct arrivals', () => {
  expect(catalogReturnHref('bpc-157', '?from=catalog&filters=https://example.org')).toBe('/catalog#result-bpc-157')
  expect(catalogReturnHref('bpc-157', '?z=2')).toBe('/catalog')
})
