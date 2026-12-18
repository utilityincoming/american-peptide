import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import VendorsPage from './page'
import VendorReviewPage, { generateMetadata } from './[id]/page'
import UsPeptidesPage, { metadata as usMetadata } from '../us-peptides/page'
import { SUBPAGE_TITLE_TEMPLATE } from '@/lib/page-meta'
import MethodologyPage from '../methodology/page'
import SourcesPage from '../sources/page'
import SourcePage from '../sources/[slug]/page'
import { PEPTIDES } from '@/lib/peptides'
import { TRUST_WEIGHTS, VENDORS, hasSourcingPage } from '@/lib/vendors'
import { EDITORIAL_CREDENTIAL, EDITORIAL_LEAD } from '@/lib/vendor-editorial'

const pages = async () => {
  const review = async (id: string) =>
    renderToStaticMarkup(await VendorReviewPage({ params: Promise.resolve({ id }) }))
  return {
    vendors: renderToStaticMarkup(VendorsPage()),
    paramount: await review('paramount-peptides'),
    absim: await review('absim-peptides'),
    us: renderToStaticMarkup(UsPeptidesPage()),
    methodology: renderToStaticMarkup(MethodologyPage()),
    sources: renderToStaticMarkup(SourcesPage()),
  }
}

// Each rendered outbound block: the vendor its first link points at, its hrefs,
// and whether it carries the COA link.
const outboundBlocks = (html: string) =>
  [...html.matchAll(/<section[^>]*>(?:(?!<\/section>)[\s\S])*?This link leaves AmericanPeptide[\s\S]*?<\/section>/g)].map(([block]) => ({
    hrefs: [...block.matchAll(/href="([^"]*)"/g)].map((m) => m[1]),
    coa: block.includes('Check their COA page'),
  }))

describe('commission-free vendor pages', () => {
  it('keeps the directory, profiles, and methodology free of affiliate CTAs', async () => {
    const rendered = await pages()
    const html = Object.values(rendered).join('\n')
    expect(html).not.toMatch(/affiliate|coupon|discount|Shop /i)
    expect(html).not.toMatch(/rel="[^"]*nofollow|rel="[^"]*sponsored/)
    const outbound = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map((m) => m[0])
    for (const tag of outbound) {
      if (tag.includes('paramount') || tag.includes('absim')) {
        expect(tag).toMatch(/rel="noopener"/)
        expect(tag).not.toMatch(/nofollow|sponsored|noreferrer/)
      }
    }
    expect(rendered.vendors).toContain('Independent reviews · 2 scored')
    expect(rendered.vendors).toContain('70/100 · Paramount Peptides · Independently documented')
    expect(rendered.vendors).toContain('40/100 · ABSIM Peptides · Vendor-claimed testing')
    expect(rendered.vendors.match(/On independence\./g)).toHaveLength(1)
    expect(rendered.us).toContain('2 US suppliers scored')
    expect(rendered.us).not.toContain('Amino Club')
    expect(rendered.us).not.toContain('Peptide Pro')
    expect(rendered.methodology).not.toMatch(/\d+ vendors currently/)
    expect(rendered.methodology).toContain('Commission / payment')
    expect(rendered.methodology).toContain('No supplier on the site carries a commission')
    expect(rendered.methodology).not.toContain('Featured partner')
    expect(rendered.sources).toContain('href="/catalog"')
    expect(rendered.sources).not.toContain('leaderboard')
    expect(rendered.vendors).toContain('max-w-[320px]')
    expect(rendered.paramount).toContain('Visit Paramount Peptides')
    expect(rendered.paramount).toContain('Check their COA page')
    expect(rendered.paramount).toContain('href="https://paramountpeptides.com/coa/"')
    expect(rendered.absim).toContain('Visit ABSIM Peptides')
    expect(rendered.absim).not.toContain('Check their COA page')
    expect(rendered.absim).toContain('scores 40 of 100')
    expect(rendered.vendors).toContain('>17<')
    expect(rendered.vendors).toContain('>19<')
    expect(rendered.vendors).toContain('title="US and Puerto Rico only."')
    expect(rendered.us).toContain('Commission / payment weighs 0')
    const weights = Object.values(TRUST_WEIGHTS).reduce((sum, n) => sum + n, 0)
    expect(weights).toBe(100)
    expect(rendered.us).toContain('>0<')
    expect(rendered.us).toContain('>100<')
  })

  it('renders the directory heading once (item 1)', async () => {
    const { vendors, us } = await pages()
    for (const html of [vendors, us]) {
      expect(html.match(/Vendor testing, coverage and COA access/g)).toHaveLength(1)
    }
  })

  it('renders the reviewer byline from one source, with no brackets (item 2)', async () => {
    const { vendors, paramount, absim } = await pages()
    for (const html of [vendors, paramount, absim]) {
      expect(html).toContain(`Reviewed by ${EDITORIAL_LEAD}, ${EDITORIAL_CREDENTIAL}`)
      const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' ')
      expect(text).not.toMatch(/\[[^\]]*\]/)
    }
  })

  it('keeps the score suffix in every profile title (item 5)', async () => {
    for (const [id, title] of [
      ['paramount-peptides', 'Paramount Peptides Review — Trust Score 70/100'],
      ['absim-peptides', 'ABSIM Peptides Review — Trust Score 40/100'],
    ]) {
      expect((await generateMetadata({ params: Promise.resolve({ id }) })).title).toBe(title)
    }
  })

  it('reads the profile meta line from the vendor shipping field (item 6)', async () => {
    const { paramount, absim } = await pages()
    const meta = (html: string) => html.match(/<p class="mt-4 text-sm text-ink-subtle">(.*?)<\/p>/)?.[1].replace(/<[^>]*>/g, '')
    expect(meta(paramount)).toBe('US and Puerto Rico only. · 70/100 · Independently documented')
    expect(meta(absim)).toBe('Ships to US · 40/100 · Vendor-claimed testing')
  })

  it('sets the /us-peptides title and description (item 7)', () => {
    expect(SUBPAGE_TITLE_TEMPLATE.replace('%s', String(usMetadata.title))).toBe(
      'Where to Buy Quality US Research Peptides — 2 Suppliers Scored | AmericanPeptide',
    )
    expect(usMetadata.description).toBe(
      'Two US research-peptide suppliers scored against a public 100-point standard, on the lab evidence they publish. No commissions, no sponsored slots.',
    )
  })

  it('gives every outbound vendor link rel="noopener" and nothing else (item 8)', async () => {
    const rendered = await pages()
    const sourcing = await Promise.all(
      PEPTIDES.filter((p) => hasSourcingPage(p.slug)).map(async (p) =>
        renderToStaticMarkup(await SourcePage({ params: Promise.resolve({ slug: p.slug }) })),
      ),
    )
    expect(sourcing).toHaveLength(7)
    const hosts = VENDORS.map((v) => new URL(v.url).hostname)
    let checked = 0
    for (const html of [...Object.values(rendered), ...sourcing]) {
      for (const [tag] of html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)) {
        const href = new URL(tag.match(/href="([^"]*)"/)![1].replace(/&amp;/g, '&'))
        if (!hosts.includes(href.hostname)) continue
        checked++
        if (tag.includes('target="_blank"')) expect(tag).toMatch(/ rel="noopener"/)
        expect(tag).not.toMatch(/nofollow|sponsored|noreferrer/)
      }
    }
    expect(checked).toBeGreaterThan(0)
  })

  it('gives the sourcing pages the profile outbound block and no affiliate copy', async () => {
    const slugs = PEPTIDES.filter((p) => hasSourcingPage(p.slug)).map((p) => p.slug)
    expect(slugs.sort()).toEqual(['bpc-157', 'epitalon', 'ghk-cu', 'ipamorelin', 'mots-c', 'tb-500', 'tesamorelin'])
    for (const slug of slugs) {
      const html = renderToStaticMarkup(await SourcePage({ params: Promise.resolve({ slug }) }))
      const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, '')
      expect(text, slug).not.toMatch(/\bShop\b|Affiliate disclosure|affiliate|sponsored|coupon|paid partner/i)
      expect(text, slug).toContain('Each vendor sits at its honest tier, strongest evidence first, and nothing is pinned above its band.')
      expect(text, slug).toMatch(/ sources, tiered by what backs the claim/)
      for (const v of VENDORS.filter((x) => html.includes(`>${x.name}<`))) {
        expect(text, `${slug} ${v.id}`).toContain(`Visit ${v.name} ↗`)
      }
      expect(text.match(/This link leaves AmericanPeptide/g)?.length, slug).toBeGreaterThan(0)
      const blocks = outboundBlocks(html)
      expect(blocks.length, slug).toBe(text.match(/This link leaves AmericanPeptide/g)?.length)
      expect(text.match(/Check their COA page/g)?.length ?? 0, slug).toBe(blocks.filter((b) => b.coa).length)
      if (text.includes('Paramount Peptides')) expect(text, slug).toContain('US and Puerto Rico only.')
      if (text.includes('ABSIM Peptides')) expect(text, slug).toContain('Ships to US')
    }
    const { vendors } = await pages()
    expect(vendors.replace(/<[^>]*>/g, '')).toContain('Peptide vendor reviews')
  })

  it('renders a COA button only for a vendor with its own coaUrl, never a duplicate href (item A)', async () => {
    const rendered = await pages()
    const sourcing = await Promise.all(
      PEPTIDES.filter((p) => hasSourcingPage(p.slug)).map(async (p) => ({
        slug: p.slug,
        html: renderToStaticMarkup(await SourcePage({ params: Promise.resolve({ slug: p.slug }) })),
      })),
    )
    const pagesWithBlocks = [
      { slug: 'paramount-profile', html: rendered.paramount },
      { slug: 'absim-profile', html: rendered.absim },
      ...sourcing,
    ]
    let blocksSeen = 0
    for (const { slug, html } of pagesWithBlocks) {
      const blocks = outboundBlocks(html)
      expect(blocks.length, slug).toBeGreaterThan(0)
      for (const block of blocks) {
        blocksSeen++
        expect(new Set(block.hrefs).size, `${slug} ${block.hrefs}`).toBe(block.hrefs.length)
        const vendor = VENDORS.find((v) => v.url === block.hrefs[0])!
        expect(vendor, slug).toBeDefined()
        expect(block.coa, `${slug} ${vendor.id}`).toBe(Boolean(vendor.coaUrl))
        expect(block.hrefs, `${slug} ${vendor.id}`).toEqual(vendor.coaUrl ? [vendor.url, vendor.coaUrl] : [vendor.url])
      }
      // One block per vendor row: no vendor's block renders twice on a page.
      const firstHrefs = blocks.map((b) => b.hrefs[0])
      expect(new Set(firstHrefs).size, slug).toBe(firstHrefs.length)
    }
    expect(blocksSeen).toBeGreaterThan(7)
  })
})
