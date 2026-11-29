import { describe, expect, it } from 'vitest'
import { metadata as home } from './page'
import { metadata as catalog } from './catalog/layout'
import { generateMetadata as monograph } from './catalog/[slug]/page'
import { generateMetadata as comparison } from './compare/[pair]/page'
import { metadata as designLab } from './tools/design-lab/layout'
import sitemap from './sitemap'
import { getPeptideBySlug } from '@/lib/peptides'
import { SUBPAGE_TITLE_TEMPLATE } from '@/lib/page-meta'
import { molecularEntityJsonLd, ORG_ID, SITE, WEBSITE_ID, webPageJsonLd } from '@/lib/schema'

describe('route metadata and schema', () => {
  it('keeps the homepage canonical and social copy aligned with its absolute title', () => {
    expect(home.alternates?.canonical).toBe('/')
    expect(home.title).toEqual({ absolute: home.openGraph?.title })
    expect(home.twitter?.title).toBe(home.openGraph?.title)
    expect(home.twitter?.description).toBe(home.description)
    expect(home.openGraph?.description).toBe(home.description)
  })

  it('keeps the monograph title template, canonical, sitemap and entity IDs aligned', async () => {
    const slug = 'semaglutide'
    const meta = await monograph({ params: Promise.resolve({ slug }) })
    const canonical = `${SITE}/catalog/${slug}`
    const peptide = getPeptideBySlug(slug)!
    const entity = molecularEntityJsonLd(peptide)
    const page = webPageJsonLd({
      url: canonical,
      name: peptide.name,
      dateModified: '2026-11-29',
      mainEntityId: `${canonical}#entity`,
    })

    expect(catalog.title).toMatchObject({ template: SUBPAGE_TITLE_TEMPLATE })
    expect(meta.title).toMatch(/^Semaglutide/)
    expect(meta.title).not.toMatch(/American\s*Peptide/i)
    expect(meta.alternates?.canonical).toBe(canonical)
    expect(meta.openGraph).toMatchObject({ url: canonical, title: meta.title })
    expect(sitemap().some(({ url }) => url === canonical)).toBe(true)
    expect(entity).toMatchObject({ '@id': `${canonical}#entity`, url: canonical })
    expect(page).toMatchObject({
      '@id': `${canonical}#webpage`,
      url: canonical,
      mainEntity: { '@id': entity['@id'] },
      isPartOf: { '@id': WEBSITE_ID },
      publisher: { '@id': ORG_ID },
    })
    expect(await monograph({ params: Promise.resolve({ slug: 'missing-fixture' }) })).toEqual({ title: 'Not Found' })
  })

  it('keeps the comparison social titles aligned and noindex tools out of the sitemap', async () => {
    const pair = 'semaglutide-vs-tirzepatide'
    const meta = await comparison({ params: Promise.resolve({ pair }) })
    expect(meta.alternates?.canonical).toBe(`${SITE}/compare/${pair}`)
    expect(meta.openGraph?.title).toBe(meta.title)
    expect(meta.twitter?.title).toBe(meta.title)
    expect(designLab.robots).toEqual({ index: false, follow: false })
    expect(sitemap().some(({ url }) => url === `${SITE}${designLab.alternates?.canonical}`)).toBe(false)
  })
})
