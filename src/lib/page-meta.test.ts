import { describe, expect, it } from 'vitest'
import { SERP_TITLE_LIMIT, SUBPAGE_TITLE_TEMPLATE, fitTitle, monographDescription, monographTitle } from './page-meta'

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

describe('fitTitle', () => {
  const rendered = (t: string) => SUBPAGE_TITLE_TEMPLATE.replace('%s', t)

  it('keeps a title that fits with the site suffix', () => {
    expect(fitTitle('BPC-157 — sequence & mechanism')).toBe('BPC-157 — sequence & mechanism')
  })

  it('falls back to the name before the em dash when the full title would be cut off', () => {
    const full = 'VIP (Vasoactive Intestinal Peptide) — sequence & mechanism'
    expect(rendered(full).length).toBeGreaterThan(SERP_TITLE_LIMIT)
    expect(fitTitle(full)).toBe('VIP (Vasoactive Intestinal Peptide)')
    expect(rendered(fitTitle(full)).length).toBeLessThanOrEqual(SERP_TITLE_LIMIT)
  })

  it('also splits on a pipe', () => {
    expect(fitTitle('Apelin-13 Peptide | APJ Receptor & Metabolic Research')).toBe('Apelin-13 Peptide')
  })
})

