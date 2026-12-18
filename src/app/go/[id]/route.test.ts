import { describe, it, expect, vi, beforeAll } from 'vitest'

// The outbound chokepoint. Since 2026-12-18 no vendor has an affiliate deal, so
// against the live VENDORS data every /go/<id> — including the retired partner
// ids still printed in old links — lands on the catalog. The redirect logic is
// kept (and exercised below against a fixture partner) so a hostile ?p= can
// never become an open redirect if the scaffold is ever used again.
// Analytics are stubbed; `after` runs its callback inline so a store error
// would surface here.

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

async function go(route: Route, id: string, query = '') {
  const res = await route.GET(new Request(`${ORIGIN}/go/${id}${query}`), { params: Promise.resolve({ id }) })
  return { status: res.status, location: res.headers.get('location') }
}

describe('/go/<id> against live data (no commissions)', () => {
  let route: Route
  let VENDORS: typeof import('@/lib/vendors').VENDORS
  let COMMUNITY: typeof import('@/lib/community')

  beforeAll(async () => {
    route = await load()
    ;({ VENDORS } = await import('@/lib/vendors'))
    COMMUNITY = await import('@/lib/community')
  })

  it('has no active affiliate partner', () => {
    expect(VENDORS.filter((v) => v.affiliate?.active)).toEqual([])
  })

  it('sends every vendor id, retired partner id, and unknown id to the catalog', async () => {
    const ids = [...VENDORS.map((v) => v.id), 'biolongevity-labs', 'no-such-vendor']
    for (const id of ids) {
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
})
