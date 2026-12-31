import { expect, it } from 'vitest'
import { referralTrends } from './referrals'
import { VENDORS } from './vendors'

// Trend maths is exercised on one partner passed in explicitly, independent of
// which live vendors currently carry an affiliate deal.
const partner = VENDORS.find((v) => v.id === 'peptide-pro')!

it('separates adjacent UTC periods across year boundaries', () => {
  const rows = referralTrends({
    '2027-01-01:peptide-pro:clicks': '3',
    '2026-12-25:peptide-pro:clicks': '5',
    '2026-12-25:peptide-pro:cents': '450',
  }, new Date('2027-01-01T10:00Z'), [partner])
  expect(rows.filter((row) => row.vendor === 'peptide-pro').map((row) => [row.clicks, row.cents]))
    .toEqual([[3, 0], [5, 450], [8, 450], [0, 0]])
})
