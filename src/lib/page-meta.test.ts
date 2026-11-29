import { describe, expect, it } from 'vitest'
import { monographDescription, monographTitle } from './page-meta'

describe('monograph metadata', () => {
  it('leads the featured title with the peptide name', () => {
    const title = monographTitle('Semaglutide', 'semaglutide')
    expect(title).toMatch(/^Semaglutide/)
    expect(title.length).toBeLessThan(60)
  })

  it.each([
    'semaglutide',
    'tirzepatide',
    'retatrutide',
    'bpc-157',
    'tb-500',
    'ghk-cu',
    'tesamorelin',
    'ipamorelin',
  ])('includes peptide-specific copy within the snippet budget for %s', (slug) => {
    const description = monographDescription(slug, 'unused')
    expect(description.toLowerCase()).toContain(slug)
    expect(description).not.toMatch(/not a (shop|store)/i)
    expect(description.length).toBeGreaterThanOrEqual(140)
    expect(description.length).toBeLessThanOrEqual(155)
  })

  it('preserves a short catalog description verbatim', () => {
    const description = 'Open reference for peptide sequences and evidence.'
    expect(monographDescription('other-peptide', description)).toBe(description)
  })

  it('truncates long catalog descriptions at a word boundary', () => {
    const prefix = 'Peptide research. '.repeat(8).trimEnd()
    const description = `${prefix} Characterization details follow.`
    expect(monographDescription('other-peptide', description)).toBe(`${prefix}…`)
  })
})
