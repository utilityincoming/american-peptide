import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Glp1 from './glp-1/page'
import Bpc157 from './bpc-157/page'
import ThymosinBeta4 from './thymosin-beta-4/page'
import GhPeptides from './gh-peptides/page'
import MusclePreservation from './muscle-preservation/page'
import Longevity from './longevity-peptides/page'
import Cognitive from './cognitive-peptides/page'
import Immune from './immune-peptides/page'
import Melanocortin from './melanocortin/page'
import { THEME_DISCLAIMER_BODY, THEME_PAGES, themeByline, type ThemePage } from '@/lib/theme-editorial'
import { HANDOFF_SOURCE_SLUGS, handoffFor } from '@/components/SourcingHandoff'
import { getVendorsForPeptide, hasSourcingPage, VENDORS } from '@/lib/vendors'

const PAGES: Record<ThemePage, () => React.ReactElement> = {
  'glp-1': Glp1,
  'bpc-157': Bpc157,
  'thymosin-beta-4': ThymosinBeta4,
  'gh-peptides': GhPeptides,
  'muscle-preservation': MusclePreservation,
  'longevity-peptides': Longevity,
  'cognitive-peptides': Cognitive,
  'immune-peptides': Immune,
  melanocortin: Melanocortin,
}

const html = Object.fromEntries(
  THEME_PAGES.map((page) => [page, renderToStaticMarkup(PAGES[page]())]),
) as Record<ThemePage, string>

const visible = (s: string) => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' ')
const count = (s: string, needle: string) => s.split(needle).length - 1

// The pages with no visible FAQ or comparison grid place the handoff at the end of their main content.
const ANCHOR: Partial<Record<ThemePage, string>> = {
  'glp-1': 'Head-to-head comparisons',
  'bpc-157': 'Head-to-head comparisons',
  'gh-peptides': 'Head-to-head comparisons',
  'muscle-preservation': 'Frequently asked questions',
  'longevity-peptides': 'Frequently asked questions',
  'cognitive-peptides': 'Frequently asked questions',
  'immune-peptides': 'Frequently Asked Questions',
}

describe('theme pages', () => {
  it.each(THEME_PAGES)('%s renders the sourcing handoff once, above its anchor', (page) => {
    const h = html[page]
    expect(count(h, 'data-sourcing-handoff=')).toBe(1)
    expect(h).toContain('Where this sits in the sourcing picture')
    expect(h).toContain('href="/methodology"')
    const anchor = ANCHOR[page]
    if (anchor) {
      const at = h.indexOf(`>${anchor}<`)
      expect(at, anchor).toBeGreaterThan(-1)
      expect(h.indexOf('data-sourcing-handoff=')).toBeLessThan(at)
      // Directly above: no other <h2> between the handoff and its anchor.
      const between = h.slice(h.indexOf('Where this sits in the sourcing picture'), at)
      expect(count(between, '<h2')).toBe(1)
    }
  })

  it('links a compound /sources page only for the mapped slugs, with {n} from the vendor count', () => {
    const branches = Object.fromEntries(THEME_PAGES.map((p) => [p, handoffFor(p).kind]))
    expect(branches).toEqual({
      'glp-1': 'standard',
      'bpc-157': 'compound',
      'thymosin-beta-4': 'compound',
      'gh-peptides': 'index',
      'muscle-preservation': 'index',
      'longevity-peptides': 'index',
      'cognitive-peptides': 'index',
      'immune-peptides': 'index',
      melanocortin: 'index',
    })
    for (const page of THEME_PAGES) {
      const h = handoffFor(page)
      if (h.kind === 'compound') {
        expect(HANDOFF_SOURCE_SLUGS).toContain(h.slug)
        expect(hasSourcingPage(h.slug)).toBe(true)
        expect(h.vendors).toBe(getVendorsForPeptide(h.slug).length)
        expect(visible(html[page])).toContain(`${h.vendors} suppliers carry ${h.name}`)
        expect(html[page]).toContain(`href="/sources/${h.slug}"`)
      } else if (h.kind === 'index') {
        expect(visible(html[page])).toContain('See every ranked source')
        expect(html[page]).toMatch(/href="\/sources"/)
      }
    }
    expect(visible(html['bpc-157'])).toContain('3 suppliers carry BPC-157')
    expect(visible(html['thymosin-beta-4'])).toContain('3 suppliers carry TB-500')
  })

  it('names and links no supplier on /glp-1, only the scoring standard', () => {
    const h = html['glp-1']
    const hrefs = [...h.matchAll(/href="([^"]*)"/g)].map((m) => m[1])
    expect(hrefs).toContain('/methodology')
    const hosts = VENDORS.map((v) => new URL(v.url).hostname)
    for (const href of hrefs) {
      expect(href).not.toMatch(/^\/(sources|vendors|us-peptides|go)(\/|$)/)
      expect(hosts.some((host) => href.includes(host)), href).toBe(false)
    }
    for (const v of VENDORS) expect(h).not.toContain(v.name)
    expect(h).not.toMatch(/Where to source|Holding lean mass through the drop/i)
  })

  it('states the scoring basis as testing evidence and policies', () => {
    for (const page of THEME_PAGES) {
      expect(visible(html[page]).replace(/\s+/g, ' '), page).toContain(
        'scored against a public 100-point standard, on the testing evidence and buyer-protection policies they publish. Scores ignore commission. Some outbound links are affiliate links. No paid placement.',
      )
    }
  })

  it.each(THEME_PAGES)('%s carries one standard disclaimer, at the bottom, and the byline', (page) => {
    const h = html[page]
    expect(count(h, 'data-theme-disclaimer')).toBe(1)
    expect(count(visible(h), THEME_DISCLAIMER_BODY)).toBe(1)
    expect(h).toContain(themeByline(page))
    expect(h.indexOf(themeByline(page))).toBeLessThan(h.indexOf('<h2'))
    expect(h.indexOf('data-theme-disclaimer')).toBeGreaterThan(h.indexOf('data-sourcing-handoff='))
  })

  it('discloses affiliate links and keeps shop, coupon and stale names off theme pages', () => {
    for (const page of THEME_PAGES) {
      const h = html[page]
      expect(visible(h)).not.toMatch(/coupon|\bShop\b|ClinicalPulse/i)
      if (h.includes('/go/')) {
        expect(visible(h)).toMatch(/commission/i)
        expect(h).toMatch(/rel="sponsored nofollow noopener"/)
      } else {
        expect(h).not.toMatch(/rel="[^"]*(nofollow|sponsored)/)
      }
    }
  })

  it('fixes the GLP-1 count, the GH heading, and the trials link', () => {
    expect(visible(html['glp-1'])).toMatch(/Research reference · 16 compounds/)
    expect(visible(html['gh-peptides']).replace(/\s+/g, ' ')).toContain('Growth Hormone Secretagogue Research Guide')
    expect(html['glp-1']).toMatch(/<a [^>]*href="\/trials"[^>]*>Clinical Trials tool<\/a>/)
  })
})
