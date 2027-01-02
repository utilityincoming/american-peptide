import { expect, it } from 'vitest'
import { COMPARISONS, getComparison } from './comparisons'
import { comparisonMarkdown } from './llms'
import { SERP_TITLE_LIMIT, SUBPAGE_TITLE_TEMPLATE } from './page-meta'

const slugs = ['enicepatide-vs-tirzepatide', 'enicepatide-vs-semaglutide']

it.each(slugs)('keeps %s within search-result limits and cites the pending record', slug => {
  const c = getComparison(slug)!
  expect(SUBPAGE_TITLE_TEMPLATE.replace('%s', c.metaTitle).length).toBeLessThanOrEqual(SERP_TITLE_LIMIT)
  expect(c.metaDescription.length).toBeLessThanOrEqual(160)
  const markdown = comparisonMarkdown(c)
  expect(markdown).toContain('cannot be ranked')
  expect(markdown).toContain('type 2 diabetes')
  expect(markdown).toContain('HbA1c')
  expect(markdown).toContain('CID pending')
  expect(markdown).toContain('SID 518139746')
  for (const source of c.sources!) expect(markdown).toContain(`[${source.label}](${source.url})`)
})

it('does not rank enicepatide against tirzepatide or semaglutide across separate trials', () => {
  for (const slug of slugs) {
    const text = JSON.stringify(getComparison(slug))
    expect(text).toContain('cannot be ranked')
    expect(text).toContain('No head-to-head trial has reported')
    expect(text).toMatch(/NCT07889648|NCT07988188/)
    expect(text).toContain('type 2 diabetes')
    expect(text).toContain('HbA1c')
    expect(text).not.toMatch(/until NCT0\d+ reports/)
  }
})

it('keeps the Phase 2 poster figures off a journal-trial footing', () => {
  const cards = COMPARISONS.flatMap(c => c.trials ?? []).filter(t => t.name === 'CT388-103')
  expect(cards).toHaveLength(2)
  for (const card of cards) {
    expect(card.result).toBe('−22.7% vs −0.2% (placebo)')
    expect(card.note).toContain('congress poster')
    expect(card.pmid).toBeUndefined()
  }
})

it('gives both estimands for both drugs, so neither looks better by method', () => {
  for (const [slug, efficacy, featured] of [
    ['enicepatide-vs-tirzepatide', '−22.5%', '−20.9% vs −3.1%'],
    ['enicepatide-vs-semaglutide', '−16.9%', '−14.9% vs −2.4%'],
  ]) {
    const c = getComparison(slug)!
    const row = c.atAGlance.find(item => item.dim === 'Mean weight change in separate trials')!
    expect(row.a).toContain('−22.7% efficacy estimand')
    expect(row.a).toContain('−18.3 points vs placebo, treatment-regimen estimand')
    expect(row.b).toContain(efficacy + ' efficacy estimand')
    expect(row.b).toContain(featured)
    const answer = c.faqs.find(item => item.q === 'Which produces more weight loss?')!.a
    for (const figure of ['−22.7%', '18.3 points', efficacy]) expect(answer).toContain(figure)
  }
})
