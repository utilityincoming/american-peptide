import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import HomePage from '../page'
import VendorsPage from './page'
import VendorReviewPage, { generateMetadata, generateStaticParams } from './[id]/page'
import UsPeptidesPage, { metadata as usMetadata } from '../us-peptides/page'
import { SUBPAGE_TITLE_TEMPLATE } from '@/lib/page-meta'
import MethodologyPage from '../methodology/page'
import SourcesPage from '../sources/page'
import SourcePage from '../sources/[slug]/page'
import { PEPTIDES } from '@/lib/peptides'
import { CERTIFICATES_NOT_VERIFIED, TRUST_WEIGHTS, VENDORS, hasSourcingPage } from '@/lib/vendors'
import { STATIC_FAQS } from '@/lib/faqs'
import { llmsIndexMarkdown } from '@/lib/llms'
import { EDITORIAL_CREDENTIAL, EDITORIAL_LEAD } from '@/lib/vendor-editorial'

const pages = async () => {
  const review = async (id: string) =>
    renderToStaticMarkup(await VendorReviewPage({ params: Promise.resolve({ id }) }))
  return {
    vendors: renderToStaticMarkup(VendorsPage()),
    paramount: await review('paramount-peptides'),
    absim: await review('absim-peptides'),
    biolongevity: await review('biolongevity-labs'),
    us: renderToStaticMarkup(UsPeptidesPage()),
    methodology: renderToStaticMarkup(MethodologyPage()),
    sources: renderToStaticMarkup(SourcesPage()),
  }
}

// One profile's metadata, HTML and Review JSON-LD.
const profile = async (id: string) => {
  const params = Promise.resolve({ id })
  const html = renderToStaticMarkup(await VendorReviewPage({ params }))
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
  return { meta: await generateMetadata({ params }), html, review: ld.find((x) => x['@type'] === 'Review') }
}

// Each rendered outbound block: the vendor its first link points at, its hrefs,
// and whether it carries the COA link.
const outboundBlocks = (html: string) =>
  [...html.matchAll(/<section[^>]*>(?:(?!<\/section>)[\s\S])*?This link leaves AmericanPeptide[\s\S]*?<\/section>/g)].map(([block]) => ({
    hrefs: [...block.matchAll(/href="([^"]*)"/g)].map((m) => m[1]),
    coa: block.includes('Check their COA page'),
  }))

const scope = (id: string) => id === 'paramount-peptides' ? 'One BPC-157 report checked' : CERTIFICATES_NOT_VERIFIED

describe('affiliate vendor pages', () => {
  it('routes scored suppliers through referral links and discloses commission', async () => {
    const rendered = await pages()
    const html = Object.values(rendered).join('\n')
    expect(html).not.toMatch(/coupon|discount|Shop /i)
    expect(html).toMatch(/Affiliate disclosure/)
    expect(html).toMatch(/commission/i)
    expect(rendered.vendors).toContain('Independent reviews · 3 scored')
    const records = [...rendered.vendors.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)].map(match => match[1])
    expect(records).toHaveLength(3)
    for (const [name, score, tier, id] of [
      ['BioLongevity Labs', 75, 'Publishes per-batch COAs', 'biolongevity-labs'],
      ['Paramount Peptides', 70, 'Publishes per-batch COAs', 'paramount-peptides'],
      ['ABSIM Peptides', 40, 'Vendor-claimed testing', 'absim-peptides'],
    ] as const) {
      const record = records.find(block => block.includes(`>${name}</h3>`))
      expect(record).toContain(`${score}/100 · ${scope(id)} · ${tier}`)
      expect(record).toContain(`href="/us-peptides#score-${id}"`)
      expect(record).toContain(`href="/vendors/${id}"`)
      expect(record).toContain(VENDORS.find(v => v.id === id)!.sourceReview!.checkedAt)
    }
    expect(rendered.vendors.match(/On independence\./g)).toHaveLength(1)
    expect(rendered.us).toContain('3 US suppliers scored')
    expect(rendered.us).toContain('href="/go/absim-peptides"')
    expect(rendered.us).toContain('href="/go/paramount-peptides"')
    expect(rendered.us).toContain('href="/go/biolongevity-labs"')
    expect(rendered.us.indexOf('Affiliate disclosure')).toBeGreaterThan(-1)
    expect(rendered.us.indexOf('Affiliate disclosure')).toBeLessThan(rendered.us.indexOf('href="/go/'))
    expect(rendered.vendors.indexOf('Affiliate disclosure')).toBeLessThan(rendered.vendors.indexOf('href="/go/'))
    expect(rendered.us).not.toContain('Amino Club')
    expect(rendered.us).not.toContain('Peptide Pro')
    expect(rendered.methodology).not.toMatch(/\d+ vendors currently/)
    expect(rendered.methodology).toContain('Commission / payment')
    expect(rendered.methodology).toContain('Commission counts for zero')
    expect(rendered.methodology).not.toContain('Featured partner')
    expect(rendered.sources).toContain('href="/catalog"')
    expect(rendered.sources).not.toContain('leaderboard')
    expect(rendered.vendors).not.toContain('max-w-[220px]')
    expect(rendered.us).not.toContain('max-w-[220px]')
    expect(rendered.us).toContain('Ships to the US, plus a limited set of countries including Canada.')
    expect(rendered.us.match(/Affiliate disclosure/g)).toHaveLength(4)
    expect(rendered.vendors.match(/Affiliate disclosure/g)).toHaveLength(4)
    expect(rendered.paramount).toContain('Visit Paramount Peptides')
    expect(rendered.paramount).toContain('href="/go/paramount-peptides"')
    expect(rendered.paramount).toContain('Check their COA page')
    expect(rendered.paramount).toContain('href="https://paramountpeptides.com/coa/"')
    expect(rendered.absim).toContain('Visit ABSIM Peptides')
    expect(rendered.absim).toContain('href="/go/absim-peptides"')
    expect(rendered.absim).not.toContain('Check their COA page')
    expect(rendered.absim).toContain('scores 40 of 100')
    expect(rendered.biolongevity).toContain('Visit BioLongevity Labs')
    expect(rendered.biolongevity).toContain('href="/go/biolongevity-labs"')
    expect(rendered.biolongevity).toContain('Check their COA page')
    expect(rendered.biolongevity).toContain('href="https://biolongevitylabs.com/coa"')
    expect(rendered.vendors).toContain('>13<')
    expect(rendered.paramount).toContain('13 compounds from our catalog')
    expect(rendered.absim).toContain('19 compounds from our catalog')
    expect(rendered.vendors).toContain('>19<')
    expect(rendered.vendors).toContain('US shipping only.')
    expect(rendered.us).toContain('Commission / payment weighs 0')
    const weights = Object.values(TRUST_WEIGHTS).reduce((sum, n) => sum + n, 0)
    expect(weights).toBe(100)
    expect(rendered.us).toContain('>0<')
    expect(rendered.us).toContain('>100<')
  })

  it('renders the directory heading once (item 1)', async () => {
    const { vendors, us } = await pages()
    expect(vendors.match(/Vendor testing, coverage and COA access/g)).toHaveLength(1)
    expect(us.match(/>Supplier dossiers</g)).toHaveLength(1)
    expect(us.match(/>Compare evidence</g)).toHaveLength(1)
    expect(us.indexOf('Compare evidence')).toBeLessThan(us.indexOf('Supplier dossiers'))
    expect(us).toContain('Show differences only')
    expect(us).toContain('Testing points')
    expect(us).toContain('Policy points')
    for (const id of ['biolongevity-labs', 'paramount-peptides', 'absim-peptides']) {
      expect(us).toContain(`href="#record-${id}"`)
      expect(us).toContain(`id="record-${id}"`)
    }
  })

  it('links each score to five traceable decisions and preserves the review limits', async () => {
    const { us } = await pages()
    for (const v of VENDORS.filter(v => us.includes(`id="record-${v.id}"`))) {
      expect(us).toContain(`href="#score-${v.id}"`)
      const panel = us.split(`id="score-${v.id}"`)[1].split('</section>')[0]
      expect(panel).toContain(v.sourceReview!.checkedAt)
      expect(panel).toContain(scope(v.id))
      expect(panel.match(/<dt /g)).toHaveLength(5)
      for (const [key, pts] of Object.entries(TRUST_WEIGHTS)) {
        expect(panel).toContain(`${v.trust[key as keyof typeof TRUST_WEIGHTS] ? pts : 0} / ${pts} pts`)
      }
      expect(panel).not.toContain('/go/')
    }
    expect(us).toContain('No direct source linked')
    expect(us).toContain('https://paramountpeptides.com/return-refund-policy/')
    expect(us).toContain('https://biolongevitylabs.com/faqs')
  })

  it('renders the reviewer byline from one source, with no brackets (item 2)', async () => {
    const { vendors, paramount, absim, biolongevity } = await pages()
    for (const html of [vendors, paramount, absim, biolongevity]) {
      expect(html).toContain(`Reviewed by ${EDITORIAL_LEAD}, ${EDITORIAL_CREDENTIAL}`)
      const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' ')
      expect(text).not.toMatch(/\[[^\]]*\]/)
    }
  })

  it('keeps a scope-limited score out of the profile title, descriptions and structured rating', async () => {
    for (const [id, title] of [
      ['paramount-peptides', 'Paramount Peptides Review'],
      ['absim-peptides', 'ABSIM Peptides Review'],
      ['biolongevity-labs', 'BioLongevity Labs Review'],
    ]) {
      const { meta, review } = await profile(id)
      expect(meta.title).toBe(title)
      expect(JSON.stringify(meta)).not.toMatch(/\d+\/100|scored \d/i)
      expect(meta.description).toContain(scope(id))
      expect(review['@type']).toBe('Review')
      expect(review).not.toHaveProperty('reviewRating')
      expect(review.reviewBody).toContain(`(${scope(id).toLowerCase()})`)
    }
  })

  it('restores the score to the title and rating when the score has no scope caveat', async () => {
    const review = VENDORS.find((v) => v.id === 'absim-peptides')!.sourceReview!
    review.certificatesChecked = true
    try {
      const { meta, review: ld, html } = await profile('absim-peptides')
      expect(meta.title).toBe('ABSIM Peptides Review — Trust Score 40/100')
      expect(meta.description).toContain('scored 40/100')
      expect(ld.reviewRating).toMatchObject({ '@type': 'Rating', ratingValue: 40, bestRating: 100 })
      expect(html.split('Compare with other vendors')[0]).not.toMatch(/certificates not verified/i)
    } finally {
      review.certificatesChecked = false
    }
  })

  it('prints the certificate caveat beside every rendered score', async () => {
    const { vendors, us, paramount, absim, biolongevity } = await pages()
    const bpc = renderToStaticMarkup(await SourcePage({ params: Promise.resolve({ slug: 'bpc-157' }) }))
    for (const [name, html] of Object.entries({ vendors, us, paramount, absim, biolongevity, bpc })) {
      const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')
      const scores = [...text.matchAll(/\b(?:75|70|40) ?(?:\/ ?100|of 100)/g)]
      expect(scores.length, name).toBeGreaterThanOrEqual(2)
      for (const m of scores) {
        expect(text.slice(m.index, m.index + 70).toLowerCase(), `${name}: ${m[0]}`).toContain(scope(m[0].startsWith('70') ? 'paramount-peptides' : 'other').toLowerCase())
      }
    }
  })

  it('separates dated document review from certificate verification and scoring', async () => {
    const { vendors, us, biolongevity, paramount, absim } = await pages()
    for (const [id, page] of [
      ['biolongevity-labs', biolongevity], ['paramount-peptides', paramount], ['absim-peptides', absim],
    ] as const) {
      expect(us).toContain(`href="/vendors/${id}#paper-trail"`)
      const trail = page.split('aria-labelledby="paper-trail"')[1].split('What remains unknown')[0]
      expect(trail.match(/<li /g)).toHaveLength(6)
      expect(trail).toContain('2026-12-31')
      expect(trail).toContain('Unresolved')
      expect(trail).not.toContain('/go/')
      expect(page).toContain('What remains unknown')
      expect(page).toContain('id="certificate-review"')
      expect(vendors).toContain(`href="/vendors/${id}#certificate-review"`)
    }
    expect(vendors).toContain('href="/vendors/biolongevity-labs#certificate-review"')
    expect(biolongevity).toContain('biol2502210002ARA290-1.pdf')
    expect(biolongevity).toContain('99.44%')
    expect(biolongevity).toContain('We did not authenticate')
    expect(us).toContain('Certificates checked for 1 of 3 suppliers')
    expect(paramount).toContain('BPC10N062226')
    expect(paramount).toContain('accuverify_code=GT6Y-MM3H')
    expect(paramount).toContain('99.443%')
    expect(paramount).toContain('11.36 mg')
    expect(paramount).not.toContain('FedEx 2Day')
    expect(absim).toContain('purchase-purpose declaration')
    expect(absim).not.toContain('GT6Y-MM3H')
    expect(absim.replace(/<[^>]+>/g, '')).toContain('SER1020260423-01')
    expect(absim).toContain('Attempted source')
  })

  it('has no profile for a supplier that is not listed', async () => {
    expect(generateStaticParams().map((p) => p.id)).toEqual(['biolongevity-labs', 'paramount-peptides', 'absim-peptides'])
    const thrown = await VendorReviewPage({ params: Promise.resolve({ id: 'amino-club' }) }).catch((e: { digest?: string }) => e)
    expect((thrown as { digest?: string }).digest).toMatch(/^NEXT_HTTP_ERROR_FALLBACK;404/)
  })

  it('makes no origin claim about listed suppliers', async () => {
    const { us } = await pages()
    const surfaces = [us, JSON.stringify(usMetadata), llmsIndexMarkdown(), JSON.stringify(STATIC_FAQS)]
    for (const s of surfaces) {
      expect(s).not.toMatch(/US-made|American-made|Independently verified|USA peptide manufacturer/i)
      // The only "made in the USA" left is the FAQ question itself.
      expect(s.replaceAll('Are research peptides made in the USA?', '')).not.toMatch(/made in (the )?USA/i)
    }
    expect(us.match(/<h1[\s\S]*?<\/h1>/)![0].replace(/<[^>]*>/g, '')).toBe('US-Based Suppliers, Scored on What They Publish')
    expect(us).toContain('"position":2,"name":"US suppliers"')
    expect(us).toContain('>US suppliers</span>')
    const home = STATIC_FAQS.find((f) => f.question === 'Are research peptides made in the USA?')!.answer
    for (const text of [us, home]) {
      expect(text).toContain('Some suppliers say so. Shipping from the US does not show US manufacture')
      expect(text).toMatch(/do not verify where any supplier makes its peptides/)
    }
  })

  it('states the 45/55 split on /us-peptides and /methodology', async () => {
    const { us, methodology } = await pages()
    const flat = (s: string) => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ')
    expect(flat(us)).toContain('Testing evidence counts for 45 points and policies for 55')
    expect(flat(methodology)).toContain('45 points for testing evidence and 55 points for buyer-protection policies')
  })

  it('uses one score summary and the same five evidence decisions as the Index', async () => {
    const { paramount, absim, biolongevity, us, vendors } = await pages()
    for (const [html, id, score, tier, shipping] of [
      [paramount, 'paramount-peptides', 70, 'Publishes per-batch COAs', 'US shipping only.'],
      [absim, 'absim-peptides', 40, 'Vendor-claimed testing', 'Ships to US'],
      [biolongevity, 'biolongevity-labs', 75, 'Publishes per-batch COAs', 'Ships to the US, plus a limited set of countries including Canada.'],
    ] as const) {
      const header = html.split('Transparency score')[1].split('</header>')[0].replace(/<[^>]*>/g, '')
      expect(header).toContain(`${score}/100${scope(id)}${tier}${shipping}`)
      const rows = (page: string) => page.split(`id="score-${id}"`)[1].split('<dl')[1].split('</dl>')[0]
      expect(rows(html)).toBe(rows(us))
      expect(html).toContain('href="/vendors#field-guide"')
      expect(html).not.toContain('· not published')
    }
    expect(paramount).toContain('without guaranteeing replacement')
    expect(biolongevity).toContain('Returns excluded')
    expect(vendors).toContain('id="field-guide"')
    expect(vendors).toContain('fictional records')
  })

  it('sets the /us-peptides title and description (item 7)', () => {
    expect(SUBPAGE_TITLE_TEMPLATE.replace('%s', String(usMetadata.title))).toBe(
      'Where to Buy US Research Peptides — 3 Suppliers Scored | AmericanPeptide',
    )
    expect(usMetadata.description).toBe(
      '3 US research-peptide suppliers scored against a public 100-point standard, on the testing evidence and buyer-protection policies they publish. Scores ignore commission. Some outbound links are affiliate links.',
    )
  })

  it('makes no payment, speed or cold-shipping promise for US suppliers', async () => {
    const { us } = await pages()
    expect(us).toContain('Why domestic sourcing')
    expect(us).toContain('US parcels skip import.')
    expect(us).toContain('US sellers answer to it.')
    expect(us).toContain('Less mail distance.')
    expect(us).not.toMatch(/chargeback|card processor|days, not weeks|faster|colder/i)
  })

  it('takes the /us-peptides supplier count from the vendor list', async () => {
    const actual = await vi.importActual<typeof import('@/lib/vendors')>('@/lib/vendors')
    const metadataFor = async (count: number) => {
      vi.resetModules()
      vi.doMock('@/lib/vendors', () => ({ ...actual, vendorsRanked: () => VENDORS.slice(0, count) }))
      try {
        return (await import('../us-peptides/page')).metadata
      } finally {
        vi.doUnmock('@/lib/vendors')
        vi.resetModules()
      }
    }
    const one = await metadataFor(1)
    expect(one.title).toBe('Where to Buy US Research Peptides — 1 Supplier Scored')
    expect(one.description).toMatch(/^1 US research-peptide supplier scored/)
    expect((await metadataFor(3)).title).toBe('Where to Buy US Research Peptides — 3 Suppliers Scored')
    const none = await metadataFor(0)
    expect(none.title).toBe('Where to Buy US Research Peptides')
    expect(none.description).toMatch(/^US research-peptide suppliers scored/)
  })

  it('shows the point split, not a verification claim, in the home page graphic', async () => {
    const html = renderToStaticMarkup(
      createElement(AppRouterContext.Provider, { value: {} as AppRouterInstance }, await HomePage()),
    )
    const figure = html.match(/The US sourcing standard<\/h2>[\s\S]*?(<figure[\s\S]*?<\/figure>)/)![1]
    expect(figure).toContain('The 100-point score: 45 points for testing evidence, 55 for buyer-protection policies.')
    expect(figure).not.toMatch(/3P|VEN|verif/i)
    const [testing, policies] = [...figure.matchAll(/<rect[^>]* width="([\d.]+)"/g)].map((m) => Number(m[1]))
    expect(testing / policies).toBeCloseTo(45 / 55)
  })

  it('gives affiliate Visit links sponsored nofollow and keeps COA lookups editorial', async () => {
    const rendered = await pages()
    const sourcing = await Promise.all(
      PEPTIDES.filter((p) => hasSourcingPage(p.slug)).map(async (p) =>
        renderToStaticMarkup(await SourcePage({ params: Promise.resolve({ slug: p.slug }) })),
      ),
    )
    expect(sourcing.length).toBeGreaterThan(7)
    let checked = 0
    for (const html of [...Object.values(rendered), ...sourcing]) {
      for (const [tag] of html.matchAll(/<a [^>]*href="\/go\/[^"]+"[^>]*>/g)) {
        checked++
        expect(tag).toMatch(/rel="sponsored nofollow noopener"/)
      }
      for (const [tag] of html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)) {
        const href = new URL(tag.match(/href="([^"]*)"/)![1].replace(/&amp;/g, '&'))
        if (!/coa/i.test(href.pathname)) continue
        checked++
        expect(tag).toMatch(/ rel="noopener"/)
        expect(tag).not.toMatch(/nofollow|sponsored|noreferrer/)
      }
    }
    expect(checked).toBeGreaterThan(0)
  })

  it('gives the sourcing pages the profile outbound block and an affiliate disclosure', async () => {
    const slugs = PEPTIDES.filter((p) => hasSourcingPage(p.slug)).map((p) => p.slug)
    expect(slugs).toEqual(expect.arrayContaining(['bpc-157', 'epitalon', 'ghk-cu', 'ipamorelin', 'mots-c', 'tb-500', 'tesamorelin']))
    expect(slugs.length).toBeGreaterThan(7)
    for (const slug of slugs) {
      const html = renderToStaticMarkup(await SourcePage({ params: Promise.resolve({ slug }) }))
      const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, '')
      expect(text, slug).not.toMatch(/\bShop\b|coupon|paid partner/i)
      expect(text, slug).toContain('Affiliate disclosure')
      expect(text, slug).toContain('Each vendor sits at its honest tier, strongest evidence first, and nothing is pinned above its band.')
      expect(text, slug).toMatch(/ sources, tiered by what backs the claim/)
      for (const v of VENDORS.filter((x) => html.includes(`>${x.name}<`))) {
        expect(text, `${slug} ${v.id}`).toContain(`Visit ${v.name} ↗`)
      }
      expect(text.match(/This link leaves AmericanPeptide/g)?.length, slug).toBeGreaterThan(0)
      const blocks = outboundBlocks(html)
      expect(blocks.length, slug).toBe(text.match(/This link leaves AmericanPeptide/g)?.length)
      expect(text.match(/Check their COA page/g)?.length ?? 0, slug).toBe(blocks.filter((b) => b.coa).length)
      if (text.includes('Paramount Peptides')) expect(text, slug).toContain('US shipping only.')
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
      { slug: 'biolongevity-profile', html: rendered.biolongevity },
      ...sourcing,
    ]
    let blocksSeen = 0
    for (const { slug, html } of pagesWithBlocks) {
      const blocks = outboundBlocks(html)
      expect(blocks.length, slug).toBeGreaterThan(0)
      for (const block of blocks) {
        blocksSeen++
        expect(new Set(block.hrefs).size, `${slug} ${block.hrefs}`).toBe(block.hrefs.length)
        const vendor = VENDORS.find((v) => `/go/${v.id}` === block.hrefs[0] || v.url === block.hrefs[0])!
        expect(vendor, slug).toBeDefined()
        const visit = vendor.affiliate?.active ? `/go/${vendor.id}` : vendor.url
        expect(block.coa, `${slug} ${vendor.id}`).toBe(Boolean(vendor.coaUrl))
        expect(block.hrefs, `${slug} ${vendor.id}`).toEqual(vendor.coaUrl ? [visit, vendor.coaUrl] : [visit])
      }
      // One block per vendor row: no vendor's block renders twice on a page.
      const firstHrefs = blocks.map((b) => b.hrefs[0])
      expect(new Set(firstHrefs).size, slug).toBe(firstHrefs.length)
    }
    expect(blocksSeen).toBeGreaterThan(7)
  })
})
