import { expect, it, vi } from 'vitest'
import { referralTrends } from './referrals'

// No vendor has a live affiliate deal any more (see src/lib/vendors.ts), so the
// reporting path is exercised against a copy of the data with peptide-pro switched on.
vi.mock('@/lib/vendors', async (orig) => {
  const real = await orig<typeof import('@/lib/vendors')>()
  return {
    ...real,
    VENDORS: real.VENDORS.map((v) =>
      v.id === 'peptide-pro' ? { ...v, affiliate: { active: true, trackedPath: '/go/peptide-pro', url: v.url } } : v,
    ),
  }
})

it('separates adjacent UTC periods across year boundaries', () => {
  const rows = referralTrends({
    '2027-01-01:peptide-pro:clicks': '3',
    '2026-12-25:peptide-pro:clicks': '5',
    '2026-12-25:peptide-pro:cents': '450',
  }, new Date('2027-01-01T10:00Z'))
  expect(rows.filter((row) => row.vendor === 'peptide-pro').map((row) => [row.clicks, row.cents]))
    .toEqual([[3, 0], [5, 450], [8, 450], [0, 0]])
})
