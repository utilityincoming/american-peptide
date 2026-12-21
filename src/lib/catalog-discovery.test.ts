import { expect, it } from 'vitest'
import { getCompoundRecord } from './compound-records'
import { approvalFilter, mechanismKey } from './catalog-discovery'
import { catalogOrigin, catalogReturnHref } from './catalog-return'

it('keeps discontinued approval separate from the other FDA statuses', () => {
  const status = (slug: string) => approvalFilter(getCompoundRecord(slug)!.approvalStatus)
  expect(status('sermorelin')).toBe('discontinued')
  expect(status('semaglutide')).toBe('yes')
  expect(status('retatrutide')).toBe('no')
})

it('matches receptor names across punctuation variants', () => {
  for (const name of ['GLP-1', 'glp1', 'GLP 1', 'GLP‑1']) {
    expect(mechanismKey('GLP-1 receptor activation')).toContain(mechanismKey(name))
  }
})

it('retains the combined research filters on return and drops unrelated parameters', () => {
  const filters = 'fda=yes&evidence=both&phase=4&area=weight-loss&mechanism=GLP-1'
  const entry = catalogOrigin('?' + filters + '&utm_source=test')
  expect(catalogReturnHref('semaglutide', '', entry))
    .toBe('/catalog?' + filters + '#result-semaglutide')
})
