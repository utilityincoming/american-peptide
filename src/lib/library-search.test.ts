import { expect, it } from 'vitest'
import { homeResults, peptideSearch } from './library-search'
import { toCatalogCard } from './catalog-card'
import { PEPTIDES } from './peptides'

const index = peptideSearch(PEPTIDES.map(toCatalogCard))

it.each([
  ['  Clinical Trials ', '/trials'],
  ['coa decoder', '/tools/coa-decoder'],
  ['Glossary', '/glossary'],
  ['Research Atlas', '/research-atlas'],
])('puts %s first and lets Enter open its page even without the catalog index', (query, href) => {
  for (const search of [index, null]) {
    const { items, destination } = homeResults(query, search)
    expect(items[0].href).toBe(href)
    expect(destination).toBe(href)
    expect(items.length).toBeLessThanOrEqual(5)
  }
})

it.each([
  ['BPC-157', 'bpc-157'], ['bpc 157', 'bpc-157'], ['Ozempic', 'semaglutide'],
  ['GEPPP', 'bpc-157'], ['Semax', 'semax'], ['DSIP', 'dsip'],
])('offers the profile for %s and keeps Enter searching the catalog', (query, slug) => {
  const { items, destination } = homeResults(query, index)
  expect(items.map(item => item.href)).toContain('/catalog/' + slug)
  expect(destination).toBeNull()
})

it('offers a near match without silently changing the search', () => {
  const result = homeResults('smaglutide', index)
  expect(result.items[0].href).toBe('/catalog/semaglutide')
  expect(result.destination).toBeNull()
})

it('leaves an unknown query to the catalog fallback', () => {
  expect(homeResults('xyz-xyz-196067', index)).toEqual({ items: [], destination: null })
})

it('keeps a broad term in the catalog instead of jumping to an arbitrary tool', () => {
  expect(homeResults('peptide', index).destination).toBeNull()
  expect(homeResults('calculator', index).destination).toBeNull()
})
