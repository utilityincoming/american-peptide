import { describe, expect, it } from 'vitest'
import { HOME_META, SERP_TITLE_LIMIT, SUBPAGE_TITLE_TEMPLATE } from './page-meta'
import {
  NAME_GUIDE_DESCRIPTION,
  NAME_GUIDE_FAQS,
  NAME_GUIDE_PATH,
  NAME_GUIDE_SITES,
  NAME_GUIDE_TITLE,
  matchesNameGuideQuery,
} from './name-guide'
import { siteGraphJsonLd } from './schema'

describe('name guide', () => {
  it('keeps the search title inside the snippet budget', () => {
    const rendered = SUBPAGE_TITLE_TEMPLATE.replace('%s', NAME_GUIDE_TITLE)
    expect(rendered.length).toBeLessThanOrEqual(SERP_TITLE_LIMIT)
    expect(NAME_GUIDE_DESCRIPTION.length).toBeGreaterThanOrEqual(140)
    expect(NAME_GUIDE_DESCRIPTION.length).toBeLessThanOrEqual(160)
  })

  it('names this site, the plural store, the listed domain and the former manufacturer', () => {
    expect(NAME_GUIDE_SITES.map((site) => site.address)).toEqual([
      'americanpeptide.com',
      'americanpeptides.us',
      'americanpeptides.com',
      'Former manufacturer; later a Bachem business',
    ])
    expect(NAME_GUIDE_FAQS).toHaveLength(4)
    expect(NAME_GUIDE_PATH).toBe('/american-peptides')
  })

  it('does not treat the plural store name as this site’s brand', () => {
    expect(HOME_META.title.startsWith('American Peptide |')).toBe(true)
    expect(HOME_META.title).not.toMatch(/^American Peptides/)
    const [org, site] = siteGraphJsonLd()['@graph']
    expect(org.alternateName).toBe('American Peptide')
    expect(site.alternateName).toBe('American Peptide')
    expect(org.alternateName).not.toBe('American Peptides')
  })

  it('recognizes name-mix-up catalog searches and ignores compound names', () => {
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
