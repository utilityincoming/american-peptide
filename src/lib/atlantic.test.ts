import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import Home from '@/app/page'
import Explore from '@/app/explore/page'
import Press from '@/app/press/page'
import homeCard from '@/app/opengraph-image'
import profileCard from '@/app/catalog/[slug]/opengraph-image'
import { AtlanticMolecule } from '@/components/AtlanticMolecule'
import { BrandGlyph } from '@/components/BrandMark'
import { mapEntry } from './map-entries'
import { mapSlugs } from './map-comparison'

describe('Atlantic', () => {
  it('leads with search, then guides and the annotated isomer pair', () => {
    const html = renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: {} as AppRouterInstance }, Home()))
    const intro = html.split('</section>')[0]
    expect(intro).toContain('id="home-search"')
    expect(intro).toContain('href="/catalog/compare"')
    expect(intro).toContain('Glutathione')
    expect(intro).not.toMatch(/research-atlas|atlas-plate|Molecular structures/)
    expect(html.indexOf('id="home-guides"')).toBeGreaterThan(intro.length)
    expect(html.indexOf('id="isomer-title"')).toBeGreaterThan(html.indexOf('id="home-guides"'))
    expect(html).toContain('/research-atlas/compare?ids=anserine,balenine')
    expect(html).toContain('href="/explore"')
    expect(html).not.toContain('FAQPage')
  })

  it('links the homepage independence notice to the FAQ on /explore', async () => {
    const render = (page: ReturnType<typeof Home>) =>
      renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: {} as AppRouterInstance }, page))
    const home = render(Home())
    expect(home).toMatch(/href="\/explore#faq"[^>]*>See common questions/)
    expect(home).toContain(' or ')
    expect(home).toMatch(/href="\/american-peptides"[^>]*>read what American peptides means/)
    for (const [, id] of home.matchAll(/href="#([^"]+)"/g)) expect(home, `#${id}`).toContain(`id="${id}"`)
    expect(render(await Explore())).toContain('id="faq"')
  })

  it('keeps the Atlantic crest in press, the downloadable wordmark and platform icons', () => {
    const html = renderToStaticMarkup(createElement(Press))
    const glyph = renderToStaticMarkup(createElement(BrandGlyph))
    const outline = glyph.match(/<path d="([^"]+)"/)![1]
    expect(html).toContain(outline)
    expect(html).toContain('href="/american-peptide.svg"')
    expect(html).toContain('href="/american-peptide-ivory.svg"')
    expect(html).toContain('Independent scientific reference')
    expect(html).not.toMatch(/Verdigris|Basalt surface|chain mark|Space Grotesk/)
    for (const file of ['american-peptide', 'american-peptide-ivory', 'maskable', 'favicon', 'favicon-light']) {
      expect(readFileSync('public/' + file + '.svg', 'utf8')).toContain(outline)
    }
  })

  it('reads every available molecular diagram and marks each methyl carbon', () => {
    for (const slug of mapSlugs) {
      const svg = renderToStaticMarkup(createElement(AtlanticMolecule, { entry: mapEntry(slug), share: true }))
      expect(svg).not.toMatch(/NaN|undefined|var\(/)
      if (slug === 'anserine' || slug === 'balenine') expect(svg.match(/stroke="#ff9b83"/g)).toHaveLength(1)
    }
  })

  it('renders home, mapped and unmapped profile cards', async () => {
    const profile = (slug: string) => profileCard({ params: Promise.resolve({ slug }) })
    for (const draw of [homeCard, () => profile('glutathione'), () => profile('matrixyl')]) {
      const png = Buffer.from(await (await draw()).arrayBuffer())
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
    }
  }, 30000)
})
