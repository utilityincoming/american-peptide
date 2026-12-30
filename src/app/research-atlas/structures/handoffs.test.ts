import { describe, expect, it } from 'vitest'
import { answerStructures, citedComparisons, comparisonFor } from './handoffs'
import { entries, selectedPair } from './models'

describe('structure links', () => {
  it('opens each profile record on the left with a related partner', () => {
    for (const entry of entries) {
      const pair = comparisonFor(entry)!
      const [a, b] = selectedPair(new URL(pair.href, 'https://americanpeptide.com').search)
      expect(entries[a]).toBe(entry)
      expect(entries[b]).toBe(pair.other)
      expect(a !== b).toBe(true)
      expect(pair.other.family).toBe(entry.family)
      const sameLigand = entries.some(e => e !== entry && e.slug === entry.slug)
      if (sameLigand) expect(pair.other.slug).toBe(entry.slug)
      else expect(pair.other.receptor).toBe(entry.receptor)
    }
  })

  it('covers exact PubMed citations and editorial source records', () => {
    for (const entry of entries) {
      const pmid = entry.pmid
      const match = citedComparisons({ url: 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/' })
      expect(match.flatMap(pair => pair.ids)).toEqual(entries.filter(e => e.pmid === pmid).map(e => e.pdb))
      expect(citedComparisons({ url: '/catalog/' + entry.slug + '#record-review', pmid })).toEqual(match)
      expect(citedComparisons({ url: '/research/citations?compound=' + entry.slug + '#featured-paper', pmid })).toEqual(match)
    }
    expect(citedComparisons({ url: 'https://pubmed.ncbi.nlm.nih.gov/35739238' })[0].href)
      .toBe('/research-atlas/structures?ids=7XMR,7XMS')
  })

  it('keeps source order, merges duplicate deposits and distinguishes related partners', () => {
    const urls = ['39019866', '34260945', '39019866'].map(pmid => ({ url: 'https://pubmed.ncbi.nlm.nih.gov/' + pmid }))
    expect(answerStructures(urls).map(e => e.pdb)).toEqual(['8YW3', '8YW4', '8YW5', '7KI0'])
    expect(answerStructures([{ ...urls[0], preferredPdbs: ['8YW5', '7XMR'] }, urls[1]]).map(e => e.pdb))
      .toEqual(['8YW5', '7KI0'])
    expect(answerStructures([{ ...urls[0], preferredPdbs: [] }])).toEqual([])
    const scoped = citedComparisons({ url: 'https://pubmed.ncbi.nlm.nih.gov/35739238/', preferredPdbs: ['7XMR'] })
    expect(scoped[0].ids).toEqual(['7XMR'])
    expect(scoped[0].related).toBe(true)
    expect(citedComparisons(urls[0]).map(p => p.related)).toEqual([false, false])
    expect(citedComparisons(urls[1])[0].related).toBe(true)
    expect(answerStructures([
      { url: urls[1].url, pmid: '39019866' },
      { url: '/catalog/tirzepatide#record-review', pmid: '39019866' },
      { url: '/catalog/retatrutide', pmid: '39019866' },
      { url: '/research/citations?compound=retatrutide&other=1#featured-paper', pmid: '39019866' },
    ])).toEqual([])
  })

  it('ignores unrelated records, query strings and prose', () => {
    for (const url of ['/catalog/somatostatin', 'https://pubmed.ncbi.nlm.nih.gov/100/',
      'https://pubmed.ncbi.nlm.nih.gov/35739238/?note=7XMR', 'PMID 35739238']) {
      expect(citedComparisons({ url })).toEqual([])
    }
    expect(citedComparisons({ url: 'https://clinicaltrials.gov/study/NCT12345678', pmid: '35739238' })).toEqual([])
  })
})
