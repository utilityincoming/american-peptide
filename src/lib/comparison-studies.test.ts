import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { introductions, MonographTitle, readings } from '@/app/catalog/[slug]/AtlanticHero'
import SelectedPapers from '@/app/research-atlas/compare/SelectedPapers'
import StudyCorrection from '@/components/StudyCorrection'
import StudyPair from '@/components/StudyPair'
import { COMPARISONS, getComparison } from './comparisons'
import { getCompoundRecord } from './compound-records'
import { presentCompound } from './compound-presenter'
import { analyses, trialCaption } from './estimands'
import { comparisonMarkdown } from './llms'
import { mapEntry } from './map-entries'

it.each([
  ['semaglutide', 2, 'treatment-policy', '−14.9% vs −2.4%', '−16.9% vs −2.4%'],
  ['tirzepatide', 4, 'treatment-regimen', '−20.9% vs −3.1%', '−22.5% vs −2.4%'],
  ['retatrutide', 2, 'treatment-policy', '−23.7% vs −4.6%', '−28.7% vs −2.1%'],
] as const)('keeps the featured %s analysis with its control in each comparison', (slug, count, analysis, result, alternative) => {
  const study = analyses[slug]
  expect(study.pmid).toBe(introductions.get(slug)?.pmid)
  const pages = COMPARISONS.filter(c => c.trials?.some(t => t.name === study.trial))
  expect(pages).toHaveLength(count)
  for (const page of pages) {
    const card = page.trials!.find(t => t.name === study.trial)!
    expect(card.arm).toContain(study.dose)
    expect(card.endpoint).toContain(analysis + ' estimand')
    expect(card.result).toBe(result + ' (placebo)')
    expect(card.note).toContain(alternative + ' with placebo')
    expect(card.pmid).toBe(study.pmid)
    expect(card.estimatesHref).toBe('/catalog/' + slug + '#estimands')
    const markdown = comparisonMarkdown(page)
    expect(markdown).toContain(trialCaption(study))
    for (const text of [analysis, result, alternative, 'pubmed.ncbi.nlm.nih.gov/' + study.pmid, card.estimatesHref!]) {
      expect(markdown).toContain(text)
    }
  }
})

it.each([
  ['epitalon', '41240216'],
  ['liraglutide', '26746470'],
])('keeps the correction in the %s column in both comparison tools', (slug, notice) => {
  const slugs = [slug, 'semaglutide']
  const papers = Object.fromEntries(slugs.map(id => {
    const pmid = introductions.get(id)!.pmid
    return [id, { ...readings.get(pmid)!, pmid, correction: createElement(StudyCorrection, { pmid }) }]
  }))
  for (const ids of [slugs, [...slugs].reverse()]) {
    for (const html of [
      renderToStaticMarkup(createElement(StudyPair, { slugs: ids })),
      renderToStaticMarkup(createElement(SelectedPapers, { pair: ids.map(mapEntry), papers })),
    ]) {
      const cards = html.split('<article ').slice(1)
      expect(cards[ids.indexOf(slug)]).toContain('https://pubmed.ncbi.nlm.nih.gov/' + notice + '/')
      expect(cards[ids.indexOf('semaglutide')]).not.toContain('Correction')
    }
  }
})

it('distinguishes the 48-week phase 2 results from the primary endpoint and TRIUMPH-4', () => {
  const cards = COMPARISONS.flatMap(c => c.trials ?? []).filter(t => t.pmid === '37366315')
  expect(cards).toHaveLength(4)
  for (const card of cards) {
    expect(card.name).toBe('Retatrutide Phase 2')
    expect(card.duration).toBe('48 wk')
    expect(card.note).toContain('primary endpoint was at 24 weeks')
    expect(card.result).toBe('−24.2% vs −2.1% (placebo)')
  }
})

it.each([
  ['tb-500', '38382158', 'TB-500', 'Ac-LKKTE'],
  ['epitalon', '40908429', 'Normal cells', 'Breast cancer cell lines'],
  ['mots-c', '25738459', 'In aging mice,', 'In mice fed a high-fat diet,'],
  ['dsip', '265572', 'Synthetic DSIP', 'The eight other peptides'],
  ['kpv', '18061177', 'In cultured cells,', 'In mice with colitis,'],
])('keeps both %s observations in the same order in the monograph and comparison', (slug, pmid, first, second) => {
  const intro = introductions.get(slug)!
  expect(intro.pmid).toBe(pmid)
  const record = getCompoundRecord(slug)!
  const props = { intro, record, view: presentCompound(record), facts: [], verification: null, children: null }
  const html = renderToStaticMarkup(createElement(MonographTitle, props))
  const rows = [...html.matchAll(/<span class="study-result"><strong>(.*?)<\/strong> (.*?)<\/span>/g)]
  expect(rows.map(row => row[1])).toEqual([first, second])
  const summary = rows.map(row => row[1] + ' ' + row[2]).join(' ')
  expect(summary).toBe(readings.get(pmid)!.finding)
  expect(html).toContain(readings.get(pmid)!.limit)
  expect(html).toContain('https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/')
  const pair = renderToStaticMarkup(createElement(StudyPair, { slugs: [slug, 'bpc-157'] }))
  expect(pair).toContain(summary)
})

it.each([
  ['tb-500-vs-ghk-cu', '889 Da', '401.91 Da'],
  ['bpc-157-vs-ghk-cu', '1419.5 Da', '401.91 Da'],
])('keeps %s molecular weights aligned with the catalog forms', (slug, a, b) => {
  const page = getComparison(slug)!
  expect(page.atAGlance.find(row => row.dim === 'Molecular weight')).toMatchObject({ a, b })
  expect(comparisonMarkdown(page)).toContain('| Molecular weight | ' + a + ' | ' + b + ' |')
})

it.each(['tb-500-vs-ghk-cu', 'bpc-157-vs-tb-500'])('distinguishes the fragment and metabolite in %s', slug => {
  const text = comparisonMarkdown(getComparison(slug)!)
  expect(text).toContain('38382158')
  expect(text).toContain('TB-500 itself did not significantly improve gap closure')
  expect(text).toContain('Ac-LKKTE')
})

it('uses the monograph form for both columns of every molecular weight row', () => {
  for (const page of COMPARISONS) {
    const row = page.atAGlance.find(item => item.dim === 'Molecular weight')
    if (!row) continue
    for (const [slug, cell] of [[page.aSlug!, row.a], [page.bSlug!, row.b]]) {
      const weight = getCompoundRecord(slug)!.molecularWeight
      expect('value' in weight && weight.value + ' Da', page.slug).toBe(cell.replace(' (with DAC)', ''))
    }
  }
})
