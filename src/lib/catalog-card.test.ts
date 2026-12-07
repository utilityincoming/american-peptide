import { describe, expect, it } from 'vitest'
import { toCatalogCard } from './catalog-card'
import { createSequenceIndex, matchesFacets, searchSequences } from './catalog-search'
import { createCatalogMatcher } from './catalog-query'
import { PEPTIDES } from './peptides'

const cards = PEPTIDES.map(toCatalogCard)

describe('catalog cards', () => {
  it('drop the monograph fields and absent optionals', () => {
    const card = toCatalogCard(PEPTIDES.find((p) => p.slug === 'bpc-157')!)
    expect(card).not.toHaveProperty('description')
    expect(card).not.toHaveProperty('faqs')
    expect(Object.values(card)).not.toContain(undefined)
  })

  it('search, facet and text-match exactly like the full records', () => {
    const full = createSequenceIndex(PEPTIDES)
    const slim = createSequenceIndex(cards)
    for (const motif of ['KPADDAG', 'LKKTETQ', 'AEDG', 'HAEGT']) {
      expect([...searchSequences(slim, motif).keys()]).toEqual([...searchSequences(full, motif).keys()])
    }
    for (const query of ['minDa=1400&maxDa=1500', 'fda=yes', 'sequence=no', 'difficulty=demanding']) {
      const params = new URLSearchParams(query)
      expect(cards.filter((c) => matchesFacets(c, params)).map((c) => c.slug))
        .toEqual(PEPTIDES.filter((p) => matchesFacets(p, params)).map((p) => p.slug))
    }
    const match = createCatalogMatcher(false)
    for (const q of ['glp', 'thymosin', 'copper', 'melanotan']) {
      expect(cards.filter((c) => match(c, q)).map((c) => c.slug))
        .toEqual(PEPTIDES.filter((p) => match(p, q)).map((p) => p.slug))
    }
  })

  it('serialize to a fraction of the full records', () => {
    const slim = JSON.stringify(cards).length
    const full = JSON.stringify(PEPTIDES).length
    expect(slim / full).toBeLessThan(0.35)
  })
})
