import { describe, it, expect } from 'vitest'
import {
  VENDORS,
  getVendorsForPeptide,
  TRUST_WEIGHTS,
  trustScore,
  signalEvidence,
  vendorSignalSummary,
  vendorTier,
  canSpotlight,
  vendorHref,
  isAffiliate,
  shipsToLabel,
  vendorsByTier,
  vendorsRanked,
  coveredByBroadCatalog,
  type Vendor,
} from '@/lib/vendors'

// The trust score drives the affiliate ranking on /us-peptides — the single
// monetization-critical number on the site. These tests pin the weights, the
// two live vendor scores, and the tier/spotlight fences so a future data or
// logic edit can't silently move a vendor's ranking.

function mkVendor(overrides: Partial<Vendor> = {}): Vendor {
  return {
    id: 'test-vendor',
    name: 'Test Vendor',
    url: 'https://example.com',
    blurb: 'test',
    peptides: ['bpc-157'],
    shipsTo: ['us'],
    trust: {
      coaOnFile: false,
      thirdPartyTested: false,
      perBatchTesting: false,
      reshipPolicy: false,
      refundPolicy: false,
    },
    ...overrides,
  }
}

describe('TRUST_WEIGHTS', () => {
  it('sums to 100 — the "100-point standard" invariant', () => {
    const sum = Object.values(TRUST_WEIGHTS).reduce((a, b) => a + b, 0)
    expect(sum).toBe(100)
  })
})

describe('trustScore', () => {
  it('scores the two live vendors to their published values', () => {
    const amino = VENDORS.find((v) => v.id === 'amino-club')!
    const absim = VENDORS.find((v) => v.id === 'absim-peptides')!
    expect(trustScore(amino)).toBe(75)
    expect(trustScore(absim)).toBe(40)
  })

  it('returns 0 with no transparency signals and 100 with all', () => {
    expect(trustScore(mkVendor())).toBe(0)
    expect(
      trustScore(
        mkVendor({
          trust: {
            coaOnFile: true,
            thirdPartyTested: true,
            perBatchTesting: true,
            reshipPolicy: true,
            refundPolicy: true,
          },
        }),
      ),
    ).toBe(100)
  })

  it('weights a COA alone at 15 points', () => {
    expect(trustScore(mkVendor({ trust: { ...mkVendor().trust, coaOnFile: true } }))).toBe(15)
  })
})

it('keeps Peptide Pro out of the editorial directory and identifies vendor-stated testing', () => {
  const vendor = VENDORS.find((v) => v.id === 'peptide-pro')!
  expect(vendor.peptides).toHaveLength(18)
  expect(vendor.directoryListed).toBe(false)
  expect(getVendorsForPeptide('bpc-157')).not.toContain(vendor)
  for (const slug of ['5-amino-1mq', 'bpc-157-tb-500', 'pinealon', 'selank', 'tb-500', 'vip']) {
    expect(getVendorsForPeptide(slug)).not.toContain(vendor)
  }
  expect(signalEvidence(vendor, 'thirdPartyTested')).toBe('Vendor-stated')
  expect(vendor.trust.purityPct).toBeUndefined()
  expect(trustScore(vendor)).toBe(75)
})

describe('vendorTier', () => {
  it('classifies documented / claimed / unvetted from the same signals', () => {
    const all = { coaOnFile: true, thirdPartyTested: true, perBatchTesting: true, reshipPolicy: true, refundPolicy: true }
    expect(vendorTier(mkVendor({ trust: all }))).toBe('documented')
    expect(vendorTier(mkVendor({ trust: { ...mkVendor().trust, coaOnFile: true } }))).toBe('claimed')
    expect(vendorTier(mkVendor())).toBe('unvetted')
  })
})

describe('canSpotlight', () => {
  it('requires an active affiliate AND a non-unvetted tier', () => {
    const claimed = { ...mkVendor().trust, coaOnFile: true }
    expect(canSpotlight(mkVendor({ affiliate: { active: true }, trust: claimed }))).toBe(true)
    expect(canSpotlight(mkVendor({ affiliate: { active: true }, trust: { ...mkVendor().trust } }))).toBe(false) // unvetted
    expect(canSpotlight(mkVendor({ trust: claimed }))).toBe(false) // not active
  })
})

describe('vendorHref', () => {
  it('uses the tracked redirect for active affiliates, homepage otherwise', () => {
    const active = mkVendor({
      affiliate: { active: true, trackedPath: '/go/test-vendor', url: 'https://example.com?ref=x' },
    })
    expect(vendorHref(active)).toBe('/go/test-vendor')

    const inactive = mkVendor()
    expect(vendorHref(inactive)).toBe('https://example.com')
  })

  it('deep-links a slug through the tracked chokepoint when a product URL exists', () => {
    const v = mkVendor({
      affiliate: {
        active: true,
        trackedPath: '/go/test-vendor',
        productUrls: { 'bpc-157': 'https://example.com/bpc-157' },
      },
    })
    expect(vendorHref(v, 'bpc-157')).toBe('/go/test-vendor?p=bpc-157')
    expect(vendorHref(v, 'ghk-cu')).toBe('/go/test-vendor') // no deep link → fallback
  })
})

describe('isAffiliate', () => {
  it('reflects the active flag only', () => {
    expect(isAffiliate(mkVendor({ affiliate: { active: true } }))).toBe(true)
    expect(isAffiliate(mkVendor())).toBe(false)
  })
})

describe('shipsToLabel', () => {
  it('renders worldwide, a region list, or empty', () => {
    expect(shipsToLabel(mkVendor({ shipsTo: ['global'] }))).toBe('Ships worldwide')
    expect(shipsToLabel(mkVendor({ shipsTo: ['us', 'ca'] }))).toBe('Ships to US, Canada')
    expect(shipsToLabel(mkVendor({ shipsTo: [] }))).toBe('')
  })
})

it('ranks the editorial directory by score, strongest first', () => {
  expect(vendorsRanked().map((v) => [v.id, trustScore(v)])).toEqual([
    ['paramount-peptides', 70],
    ['absim-peptides', 40],
  ])
})

describe('vendorsByTier', () => {
  it('groups best-first and drops empty tiers', () => {
    const documented = mkVendor({ id: 'doc', trust: { coaOnFile: true, thirdPartyTested: true, perBatchTesting: true, reshipPolicy: false, refundPolicy: false } })
    const claimed = mkVendor({ id: 'clm', trust: { coaOnFile: true, thirdPartyTested: false, perBatchTesting: false, reshipPolicy: false, refundPolicy: false } })
    const groups = vendorsByTier([documented, claimed])
    expect(groups.map((g) => g.tier.id)).toEqual(['documented', 'claimed'])
    expect(groups[0].vendors.map((v) => v.id)).toEqual(['doc'])
  })
})

describe('coveredByBroadCatalog', () => {
  it('covers ordinary peptides and unknown slugs, but not peptide-hormone entries', () => {
    expect(coveredByBroadCatalog('bpc-157')).toBe(true)
    expect(coveredByBroadCatalog('teriparatide')).toBe(false) // peptide-hormone class
    expect(coveredByBroadCatalog('this-slug-does-not-exist')).toBe(true)
  })
})

describe('affiliate deep links (live VENDORS data)', () => {
  // A deep link is only worth having if it lands somewhere real AND still pays:
  // the right catalog page, a compound the vendor is listed for, the vendor's own
  // host, and the same referral query the homepage link carries.
  // Only deep links that can actually render are held to the "lands somewhere real
  // AND still pays" invariant: a de-listed vendor (directoryListed: false) is absent
  // from getVendorsForPeptide by design, so its dormant-but-valid deep links are not
  // in scope here. The raw-map checks below still cover every vendor's data.
  const linked = VENDORS.filter((v) => v.directoryListed !== false).flatMap((v) =>
    Object.entries(v.affiliate?.productUrls ?? {}).map(([slug, url]) => ({ v, slug, url })),
  )

  it('deep-links the incretins (highest-intent traffic) at both partners that stock them', () => {
    expect(linked.length).toBeGreaterThan(0)
    for (const id of ['amino-club', 'paramount-peptides']) {
      const v = VENDORS.find((x) => x.id === id)!
      expect(Object.keys(v.affiliate?.productUrls ?? {})).toEqual(
        expect.arrayContaining(['semaglutide', 'tirzepatide', 'retatrutide']),
      )
    }
  })

  it.each(linked.map((l) => [l.v.id, l.slug, l] as const))(
    '%s → %s is a catalog slug the vendor carries, on its host, referral intact',
    (_id, slug, { v, url }) => {
      expect(getVendorsForPeptide(slug).map((x) => x.id)).toContain(v.id)

      const dest = new URL(url)
      const home = new URL(v.affiliate!.url!)
      expect(dest.protocol).toBe('https:')
      expect(dest.hostname.replace(/^www\./, '')).toBe(home.hostname.replace(/^www\./, ''))
      expect(dest.pathname).not.toBe('/')
      expect(dest.search).toBe(home.search)
    },
  )
})

it('distinguishes report support from a stated criterion without changing its points', () => {
  const vendor = mkVendor()
  expect(signalEvidence(vendor, 'coaOnFile')).toBe('Undocumented')
  vendor.trust.coaOnFile = true
  const score = trustScore(vendor)
  expect(signalEvidence(vendor, 'coaOnFile')).toBe('Vendor-stated')
  vendor.trust.reportBackedChecks = ['coaOnFile']
  expect(signalEvidence(vendor, 'coaOnFile')).toBe('COA-backed')
  expect(trustScore(vendor)).toBe(score)
})

it('keeps scored criteria separate from their supporting evidence', () => {
  const vendor = mkVendor()
  vendor.trust.coaOnFile = true
  vendor.trust.reportBackedChecks = ['coaOnFile']
  vendor.trust.reshipPolicy = true
  const summary = vendorSignalSummary(vendor)
  expect(summary).toHaveLength(5)
  expect(summary.find(row => row.key === 'coaOnFile')?.status).toBe('COA-backed')
  expect(summary.find(row => row.key === 'reshipPolicy')?.status).toBe('Vendor-stated')
  expect(summary.filter(row => row.status === 'Undocumented')).toHaveLength(3)
  expect(summary.reduce((score, row) => score + (row.earned ? row.pts : 0), 0)).toBe(trustScore(vendor))
})
