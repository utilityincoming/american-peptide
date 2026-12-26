import type { Vendor } from '@/lib/vendors'

// A made-up supplier for tests. Tests that need a vendor record with a given
// shape use this one, so removing or re-scoring a real supplier never breaks
// them. Not imported by app code.
export const FIXTURE_VENDOR = {
  id: 'fixture-labs',
  name: 'Fixture Labs',
  url: 'https://fixture.example',
  sourceReview: { checkedAt: '2026-12-01', finding: 'Opened a sample certificate.', certificatesChecked: true },
  blurb: 'Fixture supplier.',
  peptides: 'all',
  shipsTo: ['us'],
  trust: {
    namedLab: 'Fixture Analytical',
    reportBackedChecks: ['coaOnFile', 'perBatchTesting', 'thirdPartyTested'],
    coaOnFile: true,
    thirdPartyTested: true,
    perBatchTesting: true,
    purityPct: 99,
    reshipPolicy: true,
    refundPolicy: false,
  },
} satisfies Vendor
