import { expect, it } from 'vitest'
import { getCompoundRecord } from './compound-records'
import { compoundMarkdown, presentCompound } from './compound-presenter'
import { matchesCompound, publicationLabel, reviewedPmids } from './literature-review'
import { studyKinds } from './map-studies'

const literature = (slug: string) => presentCompound(getCompoundRecord(slug)!).literature

it('keeps the reviewed selections in sync with reseeding and excludes unrelated PubMed hits', () => {
  for (const slug of ['cartalax', 'vilon']) {
    const { items, selected, total } = literature(slug)
    expect(selected).toBe(true)
    expect(items).toHaveLength(total)
    expect(items.map(a => a.pmid)).toEqual(reviewedPmids(slug))
  }
  expect(literature('cartalax').items.map(a => a.pmid)).toEqual(['37782646', '37356100'])
  expect(literature('vilon').items.some(a => a.pmid === '12420071')).toBe(true)
  // Insect genome, AEDG, ERK2 salt bridge (preprint and publication), network algorithm.
  for (const [slug, pmid] of [
    ['cartalax', '33796776'], ['cartalax', '39518916'], ['vilon', '37745518'],
    ['vilon', '38537148'], ['vilon', '36395816'],
  ]) expect(matchesCompound(slug, pmid)).toBe(false)
  expect(matchesCompound('vesugen', '39518916')).toBe(true)
})

it('identifies the copper complex and flags the preprint without changing the paper title', () => {
  const pmid = '38014118'
  expect(matchesCompound('ghk', pmid)).toBe(false)
  expect(literature('ghk').items.some(a => a.pmid === pmid)).toBe(false)
  const paper = literature('ghk-cu').items.find(a => a.pmid === pmid)!
  expect(paper.title).toMatch(/^Intranasal GHK/)
  expect(paper.label).toBe('Preprint · Not peer reviewed')
  expect(publicationLabel({ pmid: '42396509', journal: 'Research square' })).toBe(paper.label)
  expect(publicationLabel({ pmid: '37035833', journal: null })).toBeNull()
})

it('distinguishes simulation from measured laboratory results without promoting it to featured evidence', () => {
  const view = presentCompound(getCompoundRecord('homocarnosine')!)
  const [article] = view.literature.items
  expect(article.pmid).toBe('38024708')
  expect(article.label).toBe('Computational study · Molecular dynamics simulation')
  expect(compoundMarkdown(view)).toContain(article.label)
  expect(studyKinds(article.pmid)).toEqual([])
})
