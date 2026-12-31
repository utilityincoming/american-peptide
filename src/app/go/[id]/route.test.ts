import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'

// The outbound chokepoint. Active partners 302 to their referral URL. Inactive
// and retired ids land on the catalog. A hostile ?p= can never become an open
// redirect. Analytics are stubbed; `after` runs its callback inline so a store
// error would surface here.

vi.mock('@/lib/referrals', () => ({
  recordReferralClick: vi.fn(async () => {}),
  recordBotClick: vi.fn(async () => {}),
}))
vi.mock('next/server', async (orig) => ({
  ...(await orig<typeof import('next/server')>()),
  after: (fn: () => unknown) => void fn(),
}))

const ORIGIN = 'https://americanpeptide.com'

type Route = typeof import('./route')

async function load(fixture?: import('@/lib/vendors').Vendor[]): Promise<Route> {
  vi.resetModules()
  if (fixture) {
    vi.doMock('@/lib/vendors', async (orig) => ({
      ...(await orig<typeof import('@/lib/vendors')>()),
      VENDORS: fixture,
    }))
  } else {
    vi.doUnmock('@/lib/vendors')
  }
  return import('./route')
}

// A desktop browser UA: /go answers non-human clients without a redirect.
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'

function request(id: string, query = '', headers: Record<string, string> = { 'user-agent': BROWSER }) {
  return new Request(`${ORIGIN}/go/${id}${query}`, { headers })
}

async function go(route: Route, id: string, query = '') {
  const res = await route.GET(request(id, query), { params: Promise.resolve({ id }) })
  return { status: res.status, location: res.headers.get('location') }
}

describe('/go/<id> against live data', () => {
  let route: Route
  let VENDORS: typeof import('@/lib/vendors').VENDORS
  let COMMUNITY: typeof import('@/lib/community')

  beforeAll(async () => {
    route = await load()
    ;({ VENDORS } = await import('@/lib/vendors'))
    COMMUNITY = await import('@/lib/community')
  })

  it('sends each active partner to its referral URL', async () => {
    const active = VENDORS.filter((v) => v.affiliate?.active && v.affiliate.url)
    expect(active.map((v) => v.id).sort()).toEqual(['absim-peptides', 'biolongevity-labs', 'paramount-peptides'])
    for (const v of active) {
      expect(await go(route, v.id), v.id).toEqual({
        status: 302,
        location: new URL(v.affiliate!.url!).href,
      })
    }
  })

  it('sends inactive, retired, and unknown ids to the catalog', async () => {
    const inactive = VENDORS.filter((v) => !v.affiliate?.active).map((v) => v.id)
    for (const id of [...inactive, 'amino-club', 'no-such-vendor']) {
      for (const q of ['', '?p=bpc-157']) {
        expect(await go(route, id, q), `${id}${q}`).toEqual({ status: 302, location: `${ORIGIN}/catalog` })
      }
    }
  })

  it('sends the community id to the fixed community URL', async () => {
    expect((await go(route, COMMUNITY.COMMUNITY_REF_ID)).location).toBe(COMMUNITY.COMMUNITY_URL)
  })
})

describe('/go/<id> redirect safety (fixture partner)', () => {
  const partner = {
    id: 'fixture-labs',
    name: 'Fixture Labs',
    url: 'https://fixture.example',
    blurb: '',
    peptides: ['bpc-157'],
    shipsTo: ['us'],
    trust: { coaOnFile: true, thirdPartyTested: true, perBatchTesting: true, reshipPolicy: false, refundPolicy: false },
    affiliate: {
      active: true,
      trackedPath: '/go/fixture-labs',
      url: 'https://fixture.example/?ref=x',
      productUrls: { 'bpc-157': 'https://fixture.example/bpc-157?ref=x' },
    },
  } satisfies import('@/lib/vendors').Vendor
  let route: Route

  beforeAll(async () => {
    route = await load([partner])
  })

  afterAll(() => {
    vi.doUnmock('@/lib/vendors')
    vi.resetModules()
  })

  it('redirects to the partner link and its supplied deep link', async () => {
    expect((await go(route, partner.id)).location).toBe(new URL(partner.affiliate.url).href)
    expect((await go(route, partner.id, '?p=bpc-157')).location).toBe(new URL(partner.affiliate.productUrls['bpc-157']).href)
  })

  it('falls back to the partner link for an unknown or hostile ?p=', async () => {
    for (const p of ['not-a-slug', 'https://evil.example/', '//evil.example', '__proto__', 'constructor']) {
      const r = await go(route, partner.id, `?p=${encodeURIComponent(p)}`)
      expect(r.location, p).toBe(new URL(partner.affiliate.url).href)
    }
  })

  it('does not redirect crawlers, headless browsers or prefetches', async () => {
    for (const headers of <Record<string, string>[]>[
      { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/131.0 Safari/537.36' },
      { 'user-agent': 'Googlebot/2.1' },
      { 'user-agent': 'Mozilla/5.0 Chrome/131.0', 'sec-purpose': 'prefetch' },
      {},
    ]) {
      const res = await route.GET(request(partner.id, '', headers), { params: Promise.resolve({ id: partner.id }) })
      expect(res.status).toBe(200)
      expect(res.headers.get('location')).toBeNull()
      expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
      expect(await res.text()).toContain('rel="sponsored nofollow noopener"')
    }
  })
})
