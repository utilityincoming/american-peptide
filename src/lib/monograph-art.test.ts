import { describe, expect, it } from 'vitest'
import { monographArt } from './monograph-art'
import { getPeptideBySlug } from './peptides'

describe('monograph artwork', () => {
  it.each([
    ['bpc-157', 15], ['ghk-cu', 3], ['tb-500', 7], ['ipamorelin', 5],
    ['tesamorelin', 44], ['epitalon', 4], ['mots-c', 16], ['pt-141', 7],
  ] as const)('keeps the actual residue count for %s', (slug, count) => {
    expect(monographArt(getPeptideBySlug(slug)!)?.count).toBe(count)
  })

  it('leaves other monographs and missing sequences unbranded', () => {
    expect(monographArt(getPeptideBySlug('liraglutide')!)).toBeUndefined()
    expect(monographArt({ slug: 'ghk-cu' })).toBeUndefined()
  })
})
