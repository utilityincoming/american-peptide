import { expect, it } from 'vitest'
import { getComparison } from './comparisons'
import { comparisonMarkdown } from './llms'
import { SERP_TITLE_LIMIT, SUBPAGE_TITLE_TEMPLATE } from './page-meta'

const slugs = ['cagrisema-vs-semaglutide', 'cagrilintide-vs-pramlintide']

it.each(slugs)('cites every trial and keeps %s within search-result limits', slug => {
  const c = getComparison(slug)!
  expect(SUBPAGE_TITLE_TEMPLATE.replace('%s', c.metaTitle).length).toBeLessThanOrEqual(SERP_TITLE_LIMIT)
  expect(c.metaDescription.length).toBeLessThanOrEqual(160)
  const markdown = comparisonMarkdown(c)
  for (const trial of c.trials!) expect(markdown).toContain('pubmed.ncbi.nlm.nih.gov/' + trial.pmid)
  for (const source of c.sources!) expect(markdown).toContain(`[${source.label}](${source.url})`)
})

it('compares CagriSema and semaglutide only within shared trials', () => {
  const c = getComparison('cagrisema-vs-semaglutide')!
  for (const trial of c.trials!) expect(trial.result).toContain('(semaglutide)')
  const text = JSON.stringify(c)
  expect(text).toContain('effect not established')
  expect(text).toContain('not approved to treat diabetes')
})

it('does not rank cagrilintide against pramlintide across separate trials', () => {
  const text = JSON.stringify(getComparison('cagrilintide-vs-pramlintide'))
  expect(text).toContain('No trial has compared them directly in people')
  expect(text).toContain('cannot be ranked')
  expect(text).toContain('Approved only with semaglutide')
})
