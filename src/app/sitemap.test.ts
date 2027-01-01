import { profileModified } from '@/lib/profile-history'
import { getCompoundRecord } from '@/lib/compound-records'
import { PEPTIDES } from '@/lib/peptides'
import { describe, it, expect } from 'vitest'
import sitemap from './sitemap'
import { COMPARISONS } from '@/lib/comparisons'
import { RESEARCH_AREAS } from '@/lib/research-areas'

// SEO-critical invariants for the XML sitemap. The failure mode these guard
// against is quiet: a page ships indexable but undeclared, search finds it on
// its own, and the sitemap never catches up. Each assertion below is one route
// class that must stay in lockstep with what the app actually serves.

const SITE = 'https://americanpeptide.com'
const routes = sitemap()
const urls = routes.map((r) => r.url)
const urlSet = new Set(urls)

describe('sitemap', () => {
  it('declares the brand trust pages (loosely-linked but indexable)', () => {
    for (const path of ['/about', '/about/contact', '/privacy', '/american-peptides']) {
      expect(urlSet.has(`${SITE}${path}`)).toBe(true)
    }
  })


  it('declares the catalog comparator landing surface', () => {
    expect(urlSet.has(`${SITE}/comparison-guides`)).toBe(true)
    expect(urlSet.has(`${SITE}/catalog/compare`)).toBe(true)
    expect(urlSet.has(`${SITE}/compare`)).toBe(false)
    expect(urlSet.has(`${SITE}/tools`)).toBe(true)
  })

  it('uses the bare origin for the homepage — no trailing slash', () => {
    expect(urlSet.has(SITE)).toBe(true)
    expect(urlSet.has(`${SITE}/`)).toBe(false)
  })

  it('never advertises a noindex / private route for crawling', () => {
    const forbidden = [
      '/workspace',
      '/offline',
      '/compounds/builder',
      '/tools/blend-calculator',
      '/tools/design-lab',
      '/tools/calculator-beta',
      '/tools/tracker',
    ]
    for (const path of forbidden) {
      expect(urlSet.has(`${SITE}${path}`)).toBe(false)
    }
  })

  it('emits lastModified only where an editorial-review date backs it', () => {
    const withLastMod = (prefix: string) =>
      routes.filter((r) => r.url.startsWith(`${SITE}${prefix}`) && r.lastModified)

    const reviewedComparisons = COMPARISONS.filter((c) => c.updated).length
    expect(withLastMod('/compare/').length).toBe(reviewedComparisons)

    const reviewedAreas = RESEARCH_AREAS.filter((a) => a.updated).length
    expect(withLastMod('/research-areas/').length).toBe(reviewedAreas)

    // Every lastModified that is present must be a real, valid date — never a
    // string that silently fails to serialize to <lastmod>.
    for (const r of routes) {
      if (r.lastModified) {
        expect(Number.isNaN(new Date(r.lastModified).getTime())).toBe(false)
      }
    }
  })

  it('uses the visible record date for every profile and excludes search states', () => {
    for (const { slug } of PEPTIDES) {
      const entry = routes.find(r => r.url === SITE + '/catalog/' + slug)
      expect(entry?.lastModified).toEqual(new Date(profileModified(getCompoundRecord(slug)!)))
    }
    expect(urls.some(url => url.includes('?'))).toBe(false)
  })

  it('contains no duplicate URLs and only absolute, on-origin URLs', () => {
    expect(urlSet.size).toBe(urls.length)
    for (const url of urls) {
      expect(url.startsWith(`${SITE}/`) || url === SITE).toBe(true)
    }
  })

  it('lists no .md twins: they are noindex agent surfaces, not search pages', () => {
    expect(urls.filter((u) => u.endsWith('.md') || u.includes('/md/'))).toEqual([])
  })
})

it('prioritizes the three reviewed monographs and preserves the comparator', () => {
  const route = (path: string) => routes.find(r => r.url === SITE + path)
  for (const slug of ['semaglutide', 'tirzepatide', 'retatrutide']) {
    expect(route('/catalog/' + slug)).toMatchObject({
      priority: 0.9, changeFrequency: 'weekly', lastModified: new Date(getCompoundRecord(slug)!.lastVerified),
    })
  }
  expect(route('/catalog/compare')?.priority).toBe(0.5)
  for (const entry of routes) {
    if (entry.url.startsWith(SITE + '/compare/')) expect(entry).toMatchObject({ priority: 0.7, changeFrequency: 'weekly' })
    if (entry.url.startsWith(SITE + '/glossary/')) expect(entry).toMatchObject({ priority: 0.4, changeFrequency: 'monthly' })
  }
})

it('omits /buy, which permanently redirects to /vendors', () => {
  expect(urls.filter((u) => u === `${SITE}/buy` || u.startsWith(`${SITE}/buy/`))).toEqual([])
})

it('lists every ranked /sources page from the scored directory', () => {
  expect(urls.filter((u) => u.startsWith(`${SITE}/sources/`)).sort()).toEqual(
    [
      'aod-9604', 'ara-290', 'bpc-157', 'cardiogen', 'cjc-1295-no-dac', 'dsip',
      'epitalon', 'foxo4-dri', 'ghk-cu', 'igf-1-lr3', 'ipamorelin', 'kpv',
      'mots-c', 'nad-plus', 'pt-141', 'selank', 'semax', 'sermorelin', 'ss-31',
      'tb-500', 'tesamorelin', 'thymogen', 'thymosin-alpha-1',
    ].map((s) => `${SITE}/sources/${s}`),
  )
})
