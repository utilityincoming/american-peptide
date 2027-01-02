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

it('lists curated enicepatide receptors on the comparison evidence panel', () => {
  const dual = renderToStaticMarkup(createElement(ComparisonEvidence, { slugs: ['enicepatide', 'tirzepatide'] }))
  expect(dual).toContain('GLP-1R, GIP-R across all selections')
  expect(dual).toContain('GLP-1R · GIP-R')
  expect(dual).not.toContain('The atlas does not document a common established target')
  const glp1 = renderToStaticMarkup(createElement(ComparisonEvidence, { slugs: ['enicepatide', 'semaglutide'] }))
  expect(glp1).toContain('GLP-1R across all selections')
  expect(glp1).not.toContain('The atlas does not document a common established target')
})

it('preserves program-specific labels and missing reviews', () => {
  const slugs = ['ghrp-2', 'mk-677', 'selank', 'kisspeptin-10']
  const html = renderToStaticMarkup(createElement(ComparisonEvidence, { slugs }))
  expect(html).toMatch(/503B compounding.*503A and 503B compounding.*No review on file.*503A compounding/)
})
