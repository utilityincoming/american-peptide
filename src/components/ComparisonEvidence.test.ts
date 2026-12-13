import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { getCompoundRecord } from '@/lib/compound-records'
import ComparisonEvidence from './ComparisonEvidence'

it('uses the catalog snapshot and links to each regulatory record', () => {
  const slugs = ['semaglutide', 'retatrutide']
  const html = renderToStaticMarkup(createElement(ComparisonEvidence, { slugs }))
  for (const slug of slugs) {
    const record = getCompoundRecord(slug)!
    expect(html).toContain(`/catalog/${slug}#specification`)
    expect(html).toContain(`${record.trials.items.length} studies`)
    expect(html).toContain(`${record.pmids.items.length} citations`)
  }
  expect(html).toMatch(/Phase 4.*FDA-approved.*Phase 3.*Not FDA-approved/)
  expect(html).not.toContain('ANDA220314')
})

it('preserves program-specific labels and missing reviews', () => {
  const slugs = ['ghrp-2', 'mk-677', 'selank', 'kisspeptin-10']
  const html = renderToStaticMarkup(createElement(ComparisonEvidence, { slugs }))
  expect(html).toMatch(/503B compounding.*503A and 503B compounding.*No review on file.*503A compounding/)
})
