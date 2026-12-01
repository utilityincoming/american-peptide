import { expect, it } from 'vitest'
import { calculatorHref, parseBenchQuery } from './bench-calculator'
import { comparisonHref, parseComparisonIds } from './comparison-ids'

it('transfers measured vial mass without clearing the receiving preset', () => {
  const href = calculatorHref({ compound: 'bpc-157', vial: '2.875', water: '-4' })
  expect(parseBenchQuery(new URL(href, 'https://example.org').search)).toEqual({
    compound: 'bpc-157', vial: '2.875',
  })
  expect(calculatorHref({ compound: '?', mw: Infinity })).toBe('/tools/reconstitution-calculator')
})

it('caps valid distinct catalog entries in selection order', () => {
  const known = new Set(['a', 'b', 'c', 'd', 'e'])
  const ids = parseComparisonIds(['unknown,a,a', '!, b,c,d,e'], known)
  expect(ids).toEqual(['a', 'b', 'c', 'd'])
  expect(comparisonHref(ids)).toBe('/catalog/compare?ids=a,b,c,d')
  expect(comparisonHref([])).toBe('/catalog/compare')
})
