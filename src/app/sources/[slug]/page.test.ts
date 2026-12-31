import { describe, it, expect } from 'vitest'
import { PEPTIDES } from '@/lib/peptides'
import { hasSourcingPage } from '@/lib/vendors'
import SourcesPage, { dynamicParams, generateStaticParams } from './page'

// A /sources/<slug> URL for a catalog compound without a ranked field must
// hand its search standing to the monograph (308), not 404. Many of these were
// in the sitemap while the vendor directory was wider.

const render = (slug: string) => SourcesPage({ params: Promise.resolve({ slug }) })

async function thrown(slug: string): Promise<{ digest?: string }> {
  try {
    await render(slug)
  } catch (e) {
    return e as { digest?: string }
  }
  throw new Error(`/sources/${slug} rendered instead of redirecting`)
}

describe('/sources/<slug>', () => {
  it('prerenders exactly the compounds with a ranked field', () => {
    expect(dynamicParams).toBe(true)
    expect(generateStaticParams().map((p) => p.slug)).toEqual(
      PEPTIDES.filter((p) => hasSourcingPage(p.slug)).map((p) => p.slug),
    )
  })

  it.each(['semaglutide', 'tirzepatide', 'retatrutide', 'follistatin', 'thymalin'])(
    'permanently redirects retired %s to its monograph',
    async (slug) => {
      expect(hasSourcingPage(slug)).toBe(false)
      expect((await thrown(slug)).digest).toMatch(new RegExp(`^NEXT_REDIRECT;replace;/catalog/${slug};308;`))
    },
  )

  it('redirects every catalog compound that has no sourcing page', async () => {
    for (const p of PEPTIDES.filter((x) => !hasSourcingPage(x.slug))) {
      expect((await thrown(p.slug)).digest, p.slug).toContain(`;/catalog/${p.slug};308;`)
    }
  })

  it('still 404s a slug outside the catalog', async () => {
    expect((await thrown('no-such-compound')).digest).toMatch(/^NEXT_HTTP_ERROR_FALLBACK;404/)
  })
})
