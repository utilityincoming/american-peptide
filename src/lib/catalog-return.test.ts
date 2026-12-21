import { expect, it } from 'vitest'
import { catalogEntryHref, catalogOrigin, catalogReturnHref } from './catalog-return'

it('round trips compound filters, including reserved characters in queries', () => {
  const origin = catalogOrigin('?q=A%2BB+%26+C&maxDa=2000&exact=1&floor=preclinical&study=animal&utm_source=example')
  expect(catalogReturnHref('bpc-157', '', origin)).toBe('/catalog?q=A%2BB+%26+C&maxDa=2000&exact=1&floor=preclinical&study=animal#result-bpc-157')
})

it('keeps return navigation internal and distinguishes unfiltered browsing from direct arrivals', () => {
  expect(catalogEntryHref('bpc-157')).toBe('/catalog/bpc-157')
  expect(catalogReturnHref('bpc-157', '', '/catalog')).toBe('/catalog#result-bpc-157')
  expect(catalogReturnHref('bpc-157', '', '/research-atlas/gallery')).toBe('/catalog')
  expect(catalogReturnHref('bpc-157', '', '/catalog/other')).toBe('/catalog')
  expect(catalogReturnHref('bpc-157', '?from=catalog&filters=q%3DBPC%252B157')).toBe('/catalog?q=BPC%2B157#result-bpc-157')
  expect(catalogReturnHref('bpc-157', '?from=catalog&filters=https://example.org')).toBe('/catalog#result-bpc-157')
  expect(catalogReturnHref('bpc-157', '?z=2')).toBe('/catalog')
})
