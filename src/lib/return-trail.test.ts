import { describe, expect, it } from 'vitest'
import { compareNames, returnHref, returnTarget } from './return-trail'

describe('return trail', () => {
  it('keeps the full atlas view, filters included', () => {
    const from = '/research-atlas/compare?ids=octreotide,lanreotide&floor=human&lane=b'
    expect(returnTarget(from)).toEqual({ href: from, label: 'map comparison' })
    expect(returnHref('/catalog/octreotide', from)).toBe('/catalog/octreotide?from=' + encodeURIComponent(from))
    expect(returnHref('/catalog/octreotide#compound-sources', from)).toBe('/catalog/octreotide?from=' + encodeURIComponent(from) + '#compound-sources')
  })

  it.each([
    'https://evil.example/research-atlas', '//evil.example/research-atlas', '/catalog/bpc-157',
    'javascript:alert(1)', '/research-atlasx', '', null,
  ])('refuses %s', value => {
    expect(returnTarget(value)).toBeNull()
    expect(returnHref('/catalog/x', value ?? '')).toBe('/catalog/x')
  })

  it('names a comparison only when both compounds are known', () => {
    expect(compareNames('/research-atlas/compare?ids=a,b', { a: 'Alpha', b: 'Beta' })).toBe('Alpha vs Beta')
    expect(compareNames('/research-atlas/compare?ids=a,z', { a: 'Alpha' })).toBeNull()
  })
})
