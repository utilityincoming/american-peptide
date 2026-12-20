import { describe, it, expect } from 'vitest'
import { LEGACY_FALLBACK, LEGACY_REDIRECTS, isLegacyPath, resolveLegacyPath } from './legacy-redirects'
import { GET } from '@/app/commerce/[...path]/route'
import sitemap from '@/app/sitemap'

// Every legacy URL must resolve to a page that answers 200: a sitemap URL. A
// destination outside the sitemap is a redirect into a 404 or a noindex page.
const LIVE = new Set(sitemap().map((r) => new URL(r.url).pathname.replace(/\/$/, '') || '/'))
const live = (path: string) => LIVE.has(path.replace(/\/$/, '') || '/')

describe('legacy /commerce/*.jsp redirects', () => {
  it('maps every explicit entry to a live page', () => {
    for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
      expect(isLegacyPath(from), from).toBe(true)
      expect(live(to), `${from} → ${to}`).toBe(true)
    }
    expect(live(LEGACY_FALLBACK)).toBe(true)
  })

  it.each([
    ['/commerce/products/bpc-157.jsp', '', '/catalog/bpc-157'],
    ['/commerce/product.jsp', '?name=Ozempic', '/catalog/semaglutide'],
    ['/commerce/product.jsp', '?sku=12345&item=Thymosin_Beta-4', '/catalog/thymosin-beta-4'],
    ['/COMMERCE/Catalog/Semaglutide.JSP', '', '/catalog/semaglutide'],
    ['/commerce/ccp12345-unknown-reagent.jsp', '', '/catalog'],
    ['/commerce/catalog/product.jsp', '?name=Ozempic&item=tirzepatide', '/catalog'],
    ['/commerce/catalog/product.jsp', '?name=Ozempic&item=semaglutide', '/catalog/semaglutide'],
    ['/commerce/%E0%A4.jsp', '', '/catalog'],
    ['/commerce/index.jsp', '', '/catalog'],
    ['/commerce/a/b/c/search.jsp', '?q=', '/catalog'],
  ])('%s%s → %s', (path, search, want) => {
    expect(resolveLegacyPath(path, search)).toBe(want)
  })

  it('resolves only to live pages, whatever the path', () => {
    const paths = ['/commerce/x.jsp', '/commerce/peptides/tirzepatide.jsp', '/commerce/products/ghk-cu.jsp', '/commerce/%E2%80%8B.jsp', '/commerce/..%2F..%2Fadmin.jsp']
    for (const p of paths) expect(live(resolveLegacyPath(p)!), p).toBe(true)
  })

  it('leaves non-legacy paths alone (404, not a redirect)', () => {
    for (const p of ['/commerce', '/commerce/', '/commerce/style.css', '/commerce/page.jspx', '/catalog/x.jsp']) {
      expect(resolveLegacyPath(p), p).toBeNull()
    }
  })

  it('answers 301 with a same-site Location, or 404', async () => {
    const hit = await GET(new Request('https://americanpeptide.com/commerce/products/bpc-157.jsp'))
    expect(hit.status).toBe(301)
    expect(hit.headers.get('location')).toBe('/catalog/bpc-157?from=legacy')
    const miss = await GET(new Request('https://americanpeptide.com/commerce/style.css'))
    expect(miss.status).toBe(404)
    const query = await GET(new Request('https://americanpeptide.com/commerce/product.jsp?name=Ozempic'))
    expect(query.headers.get('location')).toBe('/catalog/semaglutide?from=legacy')
  })
})
