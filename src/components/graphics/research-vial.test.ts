import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { COMPARISONS } from '@/lib/comparisons'
import { PEPTIDES } from '@/lib/peptides'
import { vialColor } from '@/lib/vial-color'
import { ComparisonVials, VialHero } from './ResearchVial'

describe('catalog vials', () => {
  it.each(PEPTIDES)('labels $slug within the SVG budget', compound => {
    const html = renderToStaticMarkup(createElement(VialHero, { compound }))
    expect(html).toContain(`<title>${compound.name} research vial</title><desc>`)
    expect(html).toContain('RESEARCH USE ONLY')
    expect(Buffer.byteLength(html)).toBeLessThan(8000)
  })

  it.each(COMPARISONS)('shows both sides of $slug in order, with distinct paint IDs', pair => {
    const compounds = [
      { slug: pair.aSlug!, name: pair.aName },
      { slug: pair.bSlug!, name: pair.bName },
    ]
    const html = renderToStaticMarkup(createElement(ComparisonVials, { compounds }))
    expect([...html.matchAll(/<title>(.*?)<\/title>/g)].map(m => m[1]))
      .toEqual(compounds.map(c => c.name + ' research vial'))
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1])
    expect(new Set(ids).size).toBe(ids.length)
    expect(vialColor(compounds[0].slug)).not.toBe(vialColor(compounds[1].slug))
  })
})
