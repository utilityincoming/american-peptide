import { describe, expect, it } from 'vitest'
import { curatedPairHref } from './comparisons'
import { incretins, relatedMetabolicSlugs } from './incretins'
import { fitTitle, monographTitle, SUBPAGE_TITLE_TEMPLATE } from './page-meta'
import { getPeptideBySlug } from './peptides'

describe('incretin monographs', () => {
  it.each(incretins)('retains the full branded title and FAQs for $slug', ({ name, slug }) => {
    const title = monographTitle(name, slug)
    expect(fitTitle(title)).toBe(title)
    expect(SUBPAGE_TITLE_TEMPLATE.replace('%s', title).length).toBeLessThanOrEqual(60)
    const faqs = getPeptideBySlug(slug)!.faqs!
    expect(new Set(faqs.map(f => f.q)).size).toBeGreaterThanOrEqual(8)
  })

  it.each(relatedMetabolicSlugs)('links to an existing %s monograph', slug => {
    expect(getPeptideBySlug(slug)?.name).toBeTruthy()
  })

  it.each([
    ['semaglutide', 'tirzepatide'],
    ['retatrutide', 'semaglutide'],
    ['retatrutide', 'tirzepatide'],
  ])('uses the curated %s vs %s URL in both orders', (a, b) => {
    const expected = `/compare/${a}-vs-${b}`
    expect(curatedPairHref([a, b])).toBe(expected)
    expect(curatedPairHref([b, a])).toBe(expected)
  })

  it('keeps multi-select and uncurated comparisons interactive', () => {
    expect(curatedPairHref(incretins.map(item => item.slug))).toBeUndefined()
    expect(curatedPairHref(['semaglutide', 'secretin'])).toBeUndefined()
  })
})

it('retains the tirzepatide trial suffix and five individually cited numerical findings', () => {
  const compound = getPeptideBySlug('tirzepatide')!
  expect(fitTitle(monographTitle(compound.name, compound.slug))).toMatch(/— Trial data$/)
  expect(compound.keyResearch).toHaveLength(5)
  for (const finding of compound.keyResearch!) {
    expect(finding).toMatch(/\d+\.\d+.*PMID \d+/)
  }
  expect(new Set(compound.faqs!.map(f => f.q)).size).toBeGreaterThanOrEqual(10)
})
