import { describe, expect, it } from 'vitest'
import { compactCatalogText, createCatalogMatcher, suggestCatalogMatches } from './catalog-query'
import { filterPeptides } from './catalog-api'
import { PEPTIDES } from './peptides'

const slugs = (q: string) => {
  const r = filterPeptides({ q })
  if ('error' in r) throw new Error(r.error)
  return r.items.map(p => p.slug)
}

describe('catalog query matching', () => {
  it('compacts punctuation, spacing and case', () => {
    expect(compactCatalogText(' BPC-157 ')).toBe('bpc157')
    expect(compactCatalogText('GHK–Cu')).toBe('ghkcu')
  })

  it.each([
    ['bpc 157', 'bpc-157'],
    ['bpc157', 'bpc-157'],
    ['ghk cu', 'ghk-cu'],
    ['cjc1295', 'cjc-1295-no-dac'],
    ['pt141', 'pt-141'],
    ['mots c', 'mots-c'],
    ['tb500', 'tb-500'],
  ])('finds %s regardless of punctuation', (q, slug) => {
    expect(slugs(q)).toContain(slug)
  })

  it('keeps existing substring and alias matches', () => {
    expect(slugs('ozempic')).toEqual(['semaglutide'])
    expect(slugs('semax')).toContain('semax')
  })

  it('does not join description words into spurious compact matches', () => {
    const match = createCatalogMatcher(true)
    const record = { name: 'Fixture', shortDescription: 'binds GLP 1 receptor', description: 'ab c' }
    expect(match(record, 'glp 1')).toBe(true)
    expect(match(record, 'abc')).toBe(false)
  })

  it('ignores compact matching for one- and two-character queries', () => {
    const match = createCatalogMatcher(false)
    expect(match({ name: 'B-7', shortDescription: '' }, 'b7')).toBe(false)
  })
})

describe('zero-result suggestions', () => {
  const names = (q: string) => suggestCatalogMatches(PEPTIDES, q).map(p => p.slug)

  it('suggests the compound behind a misspelling', () => {
    expect(slugs('smaglutide')).toEqual([])
    expect(names('smaglutide')[0]).toBe('semaglutide')
    expect(names('tirzepatdie')[0]).toBe('tirzepatide')
    expect(names('ozempik')).toContain('semaglutide')
  })

  it('stays quiet for short or unrelated queries', () => {
    expect(names('xq')).toEqual([])
    expect(names('zzz')).toEqual([])
    expect(names('qwertyuiop')).toEqual([])
    expect(names('x'.repeat(80))).toEqual([])
  })

  it('caps the number of suggestions', () => {
    expect(suggestCatalogMatches(PEPTIDES, 'glp', 2).length).toBeLessThanOrEqual(2)
  })
})
