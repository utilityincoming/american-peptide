import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HOME_META, SERP_TITLE_LIMIT, SUBPAGE_TITLE_TEMPLATE } from './page-meta'
import {
  NAME_GUIDE_DESCRIPTION,
  NAME_GUIDE_FAQS,
  NAME_GUIDE_PATH,
  NAME_GUIDE_TITLE,
  matchesNameGuideQuery,
} from './name-guide'
import { siteGraphJsonLd } from './schema'

const PAGE = readFileSync(new URL('../app/american-peptides/page.tsx', import.meta.url), 'utf8')
const GUIDE = readFileSync(new URL('./name-guide.ts', import.meta.url), 'utf8')
const INBOUND = [
  '../app/page.tsx',
  '../app/about/page.tsx',
  '../app/vendors/page.tsx',
  '../app/catalog/CatalogBrowser.tsx',
  '../components/Footer.tsx',
  './faqs.ts',
  './llms.ts',
  './schema.ts',
].map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'))

describe('American peptides essay', () => {
  it('keeps the search title inside the snippet budget', () => {
    const rendered = SUBPAGE_TITLE_TEMPLATE.replace('%s', NAME_GUIDE_TITLE)
    expect(rendered.length).toBeLessThanOrEqual(SERP_TITLE_LIMIT)
    expect(NAME_GUIDE_DESCRIPTION.length).toBeGreaterThanOrEqual(140)
    expect(NAME_GUIDE_DESCRIPTION.length).toBeLessThanOrEqual(160)
  })

  it('stays on this company and does not link or brief other domains', () => {
    const essay = [PAGE, GUIDE, NAME_GUIDE_DESCRIPTION, JSON.stringify(NAME_GUIDE_FAQS)]
    for (const text of essay) {
      expect(text).not.toMatch(/americanpeptides\.(com|us)/i)
      expect(text).not.toMatch(/Shreveport|for sale|Bachem/i)
    }
    for (const text of INBOUND) {
      expect(text).not.toMatch(/americanpeptides\.(com|us)/i)
    }
    expect(NAME_GUIDE_FAQS).toHaveLength(4)
    expect(NAME_GUIDE_PATH).toBe('/american-peptides')
    expect(PAGE).toContain('What are American peptides?')
  })

  it('keeps the site brand singular', () => {
    expect(HOME_META.title.startsWith('American Peptide |')).toBe(true)
    expect(HOME_META.title).not.toMatch(/^American Peptides/)
    const [org, site] = siteGraphJsonLd()['@graph']
    expect(org.alternateName).toBe('American Peptide')
    expect(site.alternateName).toBe('American Peptide')
  })

  it('recognizes the plural phrase in catalog search and ignores compound names', () => {
    for (const query of [
      'american peptides',
      'American Peptide',
      'americanpeptides',
      'americanpeptides.us',
      'American Peptide Company',
    ]) {
      expect(matchesNameGuideQuery(query)).toBe(true)
    }
    expect(matchesNameGuideQuery('bpc-157')).toBe(false)
    expect(matchesNameGuideQuery('american')).toBe(false)
    expect(matchesNameGuideQuery('peptides')).toBe(false)
  })
})
