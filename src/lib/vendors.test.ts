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
  vendorRel,
  getSpotlightVendor,
  shipsToLabel,
  vendorsByTier,
  vendorsRanked,
  coveredByBroadCatalog,
  certificateCaveat,
  CERTIFICATES_NOT_VERIFIED,
  listedPeptides,
  POLICY_POINTS,
  TESTING_POINTS,
  UNSOURCED_SLUGS,
  VENDOR_TIERS,
  type Vendor,
} from '@/lib/vendors'
import { FIXTURE_VENDOR } from '@/lib/fixtures/vendor'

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

  it('splits into 45 testing points and 55 policy points', () => {
    expect([TESTING_POINTS, POLICY_POINTS]).toEqual([45, 55])
    expect(TESTING_POINTS + POLICY_POINTS).toBe(100)
  })
})

describe('trustScore', () => {
  it('scores the live directory vendors to their published values', () => {
    const paramount = VENDORS.find((v) => v.id === 'paramount-peptides')!
    const absim = VENDORS.find((v) => v.id === 'absim-peptides')!
    const biolongevity = VENDORS.find((v) => v.id === 'biolongevity-labs')!
    expect(trustScore(paramount)).toBe(70)
    expect(trustScore(absim)).toBe(40)
    expect(trustScore(biolongevity)).toBe(75)
  })

  it('scores full testing evidence plus a reship policy at 75', () => {
    expect(trustScore(FIXTURE_VENDOR)).toBe(75)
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

it('labels the top tier as the supplier\'s own statement', () => {
  const top = VENDOR_TIERS.find((t) => t.id === 'documented')!
  expect(top.label).toBe('Publishes per-batch COAs')
  expect(top.blurb).toBe('Says it publishes third-party certificates by batch. We have not verified them independently.')
})

describe('compounds with no supplier listed', () => {
  it.each(['semaglutide', 'tirzepatide', 'retatrutide', 'cagrilintide'])('%s has no vendors', (slug) => {
    expect(UNSOURCED_SLUGS).toContain(slug)
    // Paramount's record lists it, so the empty result comes from the constant.
    expect(VENDORS.some((v) => v.peptides.includes(slug))).toBe(true)
    expect(getVendorsForPeptide(slug)).toEqual([])
    for (const v of VENDORS) expect(listedPeptides(v)).not.toContain(slug)
  })

  it('covers exactly those four and leaves every other listing alone', () => {
    expect(UNSOURCED_SLUGS).toHaveLength(4)
    const paramount = VENDORS.find((v) => v.id === 'paramount-peptides')!
    expect(listedPeptides(paramount)).toHaveLength(13)
    for (const slug of listedPeptides(paramount)) expect(getVendorsForPeptide(slug)).toContain(paramount)
    expect(listedPeptides(FIXTURE_VENDOR)).toBe('all')
  })
})

describe('certificateCaveat', () => {
  it('holds until a source review records a certificate we opened', () => {
    expect(certificateCaveat(mkVendor())).toBe(CERTIFICATES_NOT_VERIFIED)
    const review = { checkedAt: '2026-12-16', finding: '' }
    expect(certificateCaveat(mkVendor({ sourceReview: { ...review, certificatesChecked: false } }))).toBe('Certificates not verified')
    expect(certificateCaveat(mkVendor({ sourceReview: { ...review, certificatesChecked: true } }))).toBeNull()
  })

  it('records the single lab-matched certificate while preserving a scope caveat', () => {
    expect(certificateCaveat(VENDORS.find(v => v.id === 'paramount-peptides')!)).toBe('One BPC-157 report checked')
    expect(VENDORS.map((v) => [v.id, v.sourceReview?.certificatesChecked])).toEqual([
      ['absim-peptides', false],
      ['paramount-peptides', true],
      ['biolongevity-labs', false],
      ['peptide-pro', false],
    ])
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
    ['biolongevity-labs', 75],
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

describe('affiliate links (live VENDORS data)', () => {
  const REFERRALS: Record<string, string> = {
    'absim-peptides': 'https://absimpeptides.com/?ref=americanpeptide&campaign=ampep',
    'paramount-peptides': 'https://paramountpeptides.com/?ref=AMERICANPEPTIDE&campaign=ampep',
    'biolongevity-labs': 'https://biolongevitylabs.com/r/americanpeptide?campaign=ampep',
  }

  it.each(Object.entries(REFERRALS))('%s routes through /go to the referral URL', (id, url) => {
    const v = VENDORS.find((vendor) => vendor.id === id)!
    expect(v.affiliate).toMatchObject({ active: true, trackedPath: `/go/${id}`, url })
    expect(v.spotlight).toBeUndefined()
    expect(v.spotlightNote).toBeUndefined()
    expect(isAffiliate(v)).toBe(true)
    expect(vendorHref(v)).toBe(`/go/${id}`)
    expect(vendorRel(v)).toBe('sponsored nofollow noopener')
  })

  it('keeps Peptide Pro off the affiliate program and out of the directory', () => {
    const v = VENDORS.find((vendor) => vendor.id === 'peptide-pro')!
    expect(v.affiliate).toBeUndefined()
    expect(v.directoryListed).toBe(false)
    expect(isAffiliate(v)).toBe(false)
    expect(vendorHref(v)).toBe(v.url)
  })

  it('has no featured partner on any compound', () => {
    for (const slug of ['semaglutide', 'tirzepatide', 'retatrutide', 'bpc-157']) {
      expect(getSpotlightVendor(slug)).toBeUndefined()
    }
  })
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
