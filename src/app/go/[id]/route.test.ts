import { describe, it, expect, vi, beforeAll } from 'vitest'

// The outbound chokepoint, exercised through its real handler against the live
// VENDORS data: every active partner's /go/<id> redirects to its referral link,
// every supplied deep link is reachable through ?p=<slug>, and nothing a caller
// puts in the URL can redirect anywhere else. Analytics are stubbed; `after`
// runs its callback inline so a store error would surface here.

vi.mock('@/lib/referrals', () => ({
  recordReferralClick: vi.fn(async () => {}),
  recordBotClick: vi.fn(async () => {}),
}))
vi.mock('next/server', async (orig) => ({
  ...(await orig<typeof import('next/server')>()),
  after: (fn: () => unknown) => void fn(),
}))

const ORIGIN = 'https://americanpeptide.com'
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
let GET: typeof import('./route').GET
let VENDORS: typeof import('@/lib/vendors').VENDORS
let COMMUNITY: typeof import('@/lib/community')

beforeAll(async () => {
  vi.resetModules()
  ;({ GET } = await import('./route'))
  ;({ VENDORS } = await import('@/lib/vendors'))
  COMMUNITY = await import('@/lib/community')
})

async function go(id: string, query = '') {
  const res = await GET(new Request(`${ORIGIN}/go/${id}${query}`, { headers: { 'user-agent': BROWSER } }), { params: Promise.resolve({ id }) })
  return { status: res.status, location: res.headers.get('location') }
}

const href = (u: string) => new URL(u).href
const active = () => VENDORS.filter((v) => v.affiliate?.active && v.affiliate.url)

describe('/go/<partner>', () => {
  it('has at least one active partner', () => {
    expect(active().length).toBeGreaterThan(0)
  })

  it('advertises each partner at /go/<its id>', () => {
    for (const v of active()) expect(v.affiliate!.trackedPath, v.id).toBe(`/go/${v.id}`)
  })

  it('redirects every active partner to its https referral link', async () => {
    for (const v of active()) {
      const r = await go(v.id)
      expect(r.status, v.id).toBe(302)
      expect(r.location, v.id).toBe(href(v.affiliate!.url!))
      expect(new URL(r.location!).protocol, v.id).toBe('https:')
    }
  })

  it('preserves the Peptide Pro homepage referral even with a catalog slug', async () => {
    expect(await go('peptide-pro', '?p=bpc-157')).toEqual({
      status: 302,
      location: 'https://peptidepro.io/?wlr_ref=REF-052-ISG&utm_campaign=ampep',
    })
  })

  it('redirects every supplied deep link through ?p=<slug>', async () => {
    let n = 0
    for (const v of active()) {
      for (const [slug, url] of Object.entries(v.affiliate!.productUrls ?? {})) {
        const r = await go(v.id, `?p=${encodeURIComponent(slug)}`)
        expect(r.location, `${v.id} ${slug}`).toBe(href(url))
        n++
      }
    }
    expect(n).toBeGreaterThan(0)
  })

  it('falls back to the referral link for an unknown or hostile ?p=', async () => {
    for (const v of active()) {
      for (const p of ['not-a-slug', 'https://evil.example/', '//evil.example', '__proto__', 'constructor']) {
        const r = await go(v.id, `?p=${encodeURIComponent(p)}`)
        expect(r.location, `${v.id} ?p=${p}`).toBe(href(v.affiliate!.url!))
      }
    }
  })

  it('sends an unknown or inactive partner to the catalog', async () => {
    expect((await go('no-such-vendor')).location).toBe(`${ORIGIN}/catalog`)
    for (const v of VENDORS.filter((x) => !x.affiliate?.active)) {
      expect((await go(v.id)).location, v.id).toBe(`${ORIGIN}/catalog`)
    }
  })

  it('sends the community id to the fixed community URL', async () => {
    expect((await go(COMMUNITY.COMMUNITY_REF_ID)).location).toBe(COMMUNITY.COMMUNITY_URL)
  })
})

// The code a reader types at checkout. Some partners use one string for the
// link parameter and the coupon, some use two; which is which comes from the
// partner (see the comments in src/lib/vendors.ts). This table pins it, so a
// change to a link or a code that breaks the pairing fails here. Whether the
// code is still live at the partner's checkout can only be confirmed by the
// partner: see docs/outbound-links.md.
const CODE_IN_LINK: Record<string, boolean | null> = {
  'amino-club': true,
  'absim-peptides': true,
  'paramount-peptides': true, // link ?ref=AMERICANPEPTIDE&coupon_code=americanpeptide5 (dashboard, 2026-12-10)
  'peptide-pro': null, // referral only, no checkout code
  'biolongevity-labs': true,
}

describe('coupon codes', () => {
  it('pins how every active partner code relates to its link', () => {
    expect(Object.keys(CODE_IN_LINK).sort()).toEqual(active().map((v) => v.id).sort())
  })

  it.each(Object.entries(CODE_IN_LINK))('%s: code in link = %s', (id, inLink) => {
    const v = VENDORS.find((x) => x.id === id)!
    const code = v.affiliate!.code
    if (inLink === null) {
      expect(code, id).toBeUndefined()
      return
    }
    expect(code, id).toMatch(/^[A-Za-z0-9-]{3,40}$/)
    const links = [v.affiliate!.url!, ...Object.values(v.affiliate!.productUrls ?? {})].map((u) => u.toLowerCase())
    for (const link of links) expect(link.includes(code!.toLowerCase()), link).toBe(inLink)
  })
})

// The high-traffic slugs #162, #163 and #164 asked each partner to deep-link.
// Every one is mapped to a partner-supplied product URL, or listed in NOT_SOLD
// with the reason; a link that silently drops out of vendors.ts fails here.
const REQUESTED: Record<string, string[]> = {
  'absim-peptides': ['bpc-157', 'tb-500', 'ghk-cu', 'sermorelin', 'ipamorelin', 'cjc-1295-no-dac', 'tesamorelin', 'aod-9604', 'dsip', 'epitalon', 'kpv', 'mots-c', 'nad-plus', 'pt-141', 'selank', 'semax', 'ss-31'],
  'paramount-peptides': ['semaglutide', 'tirzepatide', 'retatrutide'],
  'amino-club': ['semaglutide', 'tirzepatide', 'retatrutide', 'bpc-157', 'tb-500', 'ghk-cu', 'sermorelin', 'ipamorelin', 'cjc-1295-no-dac', 'tesamorelin', 'mots-c', 'epitalon', 'ss-31', 'selank', 'semax', 'pt-141'],
}
const NOT_SOLD: Record<string, Record<string, string>> = {
  'amino-club': {
    'cjc-1295-no-dac': 'sold only as a CJC/Ipamorelin blend',
    'ss-31': 'not listed by the partner',
  },
}

describe('deep link coverage (#162, #163, #164)', () => {
  it.each(Object.entries(REQUESTED))('%s maps every requested slug it sells', (id, slugs) => {
    const urls = VENDORS.find((v) => v.id === id)!.affiliate!.productUrls ?? {}
    const unmapped = slugs.filter((s) => !Object.hasOwn(urls, s) && !NOT_SOLD[id]?.[s])
    expect(unmapped).toEqual([])
    for (const s of Object.keys(NOT_SOLD[id] ?? {})) expect(Object.hasOwn(urls, s), `${id} ${s} is now mapped; drop it from NOT_SOLD`).toBe(false)
  })
})

describe('/go/<partner> for non-human clients', () => {
  const asBot = (id: string, headers: Record<string, string>) =>
    GET(new Request(`${ORIGIN}/go/${id}`, { headers }), { params: Promise.resolve({ id }) })

  it('does not redirect crawlers, headless browsers or prefetches', async () => {
    const v = active()[0]
    for (const headers of <Record<string, string>[]>[
      { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/131.0 Safari/537.36' },
      { 'user-agent': 'Googlebot/2.1' },
      { 'user-agent': 'Mozilla/5.0 Chrome/131.0', 'sec-purpose': 'prefetch' },
      {},
    ]) {
      const res = await asBot(v.id, headers)
      expect(res.status).toBe(200)
      expect(res.headers.get('location')).toBeNull()
      expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
      expect(await res.text()).toContain('rel="sponsored nofollow noopener"')
    }
  })

  it('still redirects a real browser', async () => {
    const v = active()[0]
    const res = await asBot(v.id, { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36' })
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe(href(v.affiliate!.url!))
  })
})
