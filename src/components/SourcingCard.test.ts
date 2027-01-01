import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import SourcingCard from './SourcingCard'
import VendorOutbound from './VendorOutbound'
import { getVendorsForPeptide, trustScore } from '@/lib/vendors'

// The theme pages' "Where to source" card uses the same outbound block as the
// vendor profiles and /sources rows (VendorOutbound): a leaving-site note, a
// /go referral link, the COA link when the vendor publishes one, sponsored
// rel, and the FTC disclosure. No shop copy.

const bestFor = (slugs: string[]) =>
  slugs.flatMap((s) => getVendorsForPeptide(s)).sort((a, b) => trustScore(b) - trustScore(a))[0]

describe('SourcingCard', () => {
  it.each([
    [['bpc-157', 'tb-500', 'ghk-cu']], // /bpc-157
    [['selank', 'semax', 'dsip']], // /cognitive-peptides
    [['pt-141', 'melanotan-1']], // /melanocortin
  ])('renders the profile outbound block for %j', (slugs) => {
    const html = renderToStaticMarkup(createElement(SourcingCard, { slugs }))
    const best = bestFor(slugs)
    expect(best).toBeDefined()
    expect(html).toContain(renderToStaticMarkup(createElement(VendorOutbound, { vendor: best })))
    expect(html).toContain(`Transparency score · ${trustScore(best)}/100`)
    expect(html).not.toMatch(/Certificates not verified|report checked/i)

    const text = html.replace(/<[^>]*>/g, '')
    expect(text).not.toMatch(/\bShop\b|coupon|Featured|Referral code/i)
    expect(text).toContain('Affiliate disclosure')
    expect(html).toContain(`href="/go/${best.id}"`)
    expect(html).toMatch(/rel="sponsored nofollow noopener"/)
  })

  it('attributes testing signals to the supplier', () => {
    const text = renderToStaticMarkup(createElement(SourcingCard, { slugs: ['tb-500'] })).replace(/<[^>]*>/g, '|')
    expect(text).toContain('|Supplier states independent HPLC/MS testing|')
    expect(text).toContain('|Supplier states per-batch (lot-level) COAs|')
    expect(text).not.toMatch(/\|(Independent HPLC|Per-batch)/)
  })

  it('renders nothing for compounds with no supplier listed', () => {
    expect(renderToStaticMarkup(createElement(SourcingCard, { slugs: ['semaglutide', 'tirzepatide', 'retatrutide', 'cagrilintide'] }))).toBe('')
  })
})
