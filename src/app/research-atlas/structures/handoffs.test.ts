import { describe, expect, it } from 'vitest'
import { citedComparisons, comparisonFor } from './handoffs'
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

  it('ignores unrelated records, query strings and prose', () => {
    for (const url of ['/catalog/somatostatin', 'https://pubmed.ncbi.nlm.nih.gov/100/',
      'https://pubmed.ncbi.nlm.nih.gov/35739238/?note=7XMR', 'PMID 35739238']) {
      expect(citedComparisons({ url })).toEqual([])
    }
    expect(citedComparisons({ url: 'https://clinicaltrials.gov/study/NCT12345678', pmid: '35739238' })).toEqual([])
  })
})
