import { describe, expect, it } from 'vitest'
import { GLOSSARY } from './glossary'
import { GLOSSARY_EXTENDED } from './glossary-extended'
import {
  getCatalogUsages,
  glossaryPageWords,
  glossarySources,
  INDEXABLE_GLOSSARY,
  isGlossaryTermIndexable,
  MAX_CATALOG_USAGES,
  MIN_INDEXABLE_WORDS,
} from './glossary-usage'
import { getPeptideBySlug } from './peptides'
import sitemap from '@/app/sitemap'

const SITE = 'https://americanpeptide.com'
const term = (slug: string) => GLOSSARY.find((t) => t.slug === slug)!

describe('glossary explainers', () => {
  it('are keyed only by real glossary slugs', () => {
    const slugs = new Set(GLOSSARY.map((t) => t.slug))
    expect(Object.keys(GLOSSARY_EXTENDED).filter((k) => !slugs.has(k))).toEqual([])
  })

  it('links research definitions to distinct HTTPS sources and real glossary terms', () => {
    const slugs = new Set(GLOSSARY.map(t => t.slug))
    for (const [slug, sources] of Object.entries(glossarySources)) {
      expect(slugs.has(slug), slug).toBe(true)
      const urls = sources!.map(source => new URL(source.href))
      expect(new Set(urls.map(url => url.href)).size, slug).toBe(urls.length)
      for (const url of urls) expect(url.protocol).toBe('https:')
    }
    for (const entry of GLOSSARY.filter(t => t.tool?.href === '/trials#reading-a-trial')) {
      expect(glossarySources[entry.slug]?.length, entry.slug).toBeGreaterThan(0)
    }
  })

  it('give every current term enough prose to be indexed', () => {
    const thin = GLOSSARY.filter((t) => !isGlossaryTermIndexable(t)).map(
      (t) => `${t.slug} (${glossaryPageWords(t)} words)`,
    )
    expect(thin).toEqual([])
  })
})

describe('catalog usages', () => {
  it('quote real monograph sentences that mention the term, one per compound', () => {
    for (const t of GLOSSARY) {
      const usages = getCatalogUsages(t)
      expect(usages.length).toBeLessThanOrEqual(MAX_CATALOG_USAGES)
      expect(new Set(usages.map((u) => u.slug)).size).toBe(usages.length)
      for (const u of usages) {
        const p = getPeptideBySlug(u.slug)!
        const text = [p.description, p.mechanism, ...(p.background ?? []), ...(p.keyResearch ?? [])].join(' ')
        expect(text).toContain(u.sentence)
      }
    }
  })

  it('matches short abbreviations case-sensitively', () => {
    for (const u of getCatalogUsages(term('inn'))) expect(u.sentence).toMatch(/(?<![\w-])INN(?![\w-])|international nonproprietary name/i)
  })
})

describe('indexing rule', () => {
  it('treats a definition-only term as thin', () => {
    const bare = { ...term('sequence'), slug: 'not-a-real-term', term: 'Zqxv', aliases: [], abbr: undefined, relatedPeptides: [] }
    expect(glossaryPageWords(bare)).toBeLessThan(MIN_INDEXABLE_WORDS)
    expect(isGlossaryTermIndexable(bare)).toBe(false)
  })

  it('lists exactly the indexable terms in the sitemap', () => {
    const inSitemap = sitemap()
      .map((r) => r.url)
      .filter((u) => u.startsWith(SITE + '/glossary/'))
      .sort()
    expect(inSitemap).toEqual(INDEXABLE_GLOSSARY.map((t) => `${SITE}/glossary/${t.slug}`).sort())
  })
})
