import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getPeptideBySlug } from '@/lib/peptides'
import { sequenceGrid } from '@/lib/incretin-sequence'
import { incretins } from '@/lib/incretins'
import StructurePreview from '../StructurePreview'
import { VialHero } from './ResearchVial'
import { TrialCharts, ReceptorPanel } from './IncretinFigures'

describe('incretin illustrations', () => {
  it.each([
    ['semaglutide', 20, [2, 28]],
    ['tirzepatide', 20, [2, 13]],
    ['retatrutide', 17, [2, 20, 13]],
  ] as const)('uses local backbone positions for %s', (slug, lysine, positions) => {
    expect(sequenceGrid(slug)).toMatchObject({ lysine, positions })
  })

  it.each(incretins)('renders labelled, compact SVGs and a populated dialog for $slug', compound => {
    const peptide = getPeptideBySlug(compound.slug)!
    const card = renderToStaticMarkup(createElement(StructurePreview, {
      name: peptide.name, peptide, inlineOnly: true, cid: peptide.pubchemCid,
      formula: peptide.molecularFormula, molecularWeight: peptide.molecularWeight,
    }))
    expect(card.split('<dialog')[1]).toContain(`<title>${compound.name} 2D structure</title>`)
    const html = card + renderToStaticMarkup(createElement(VialHero, { compound }))
      + renderToStaticMarkup(createElement(ReceptorPanel, { compound }))
      + renderToStaticMarkup(createElement(TrialCharts))
    for (const [svg] of html.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)) {
      expect(svg).toContain('viewBox=')
      if (svg.includes('aria-hidden="true"') && !svg.includes('role="img"')) {
        expect(svg).toContain('focusable="false"')
        continue
      }
      expect(svg).toMatch(/role="img"[^>]*><title>[^<]+<\/title><desc>[^<]+<\/desc>/)
      expect(Buffer.byteLength(svg)).toBeLessThanOrEqual(8000)
    }
  })

  it('keeps all estimates and the matching placebo in each panel and table', () => {
    const html = renderToStaticMarkup(createElement(TrialCharts))
    expect(html).not.toContain('Graphic by AmericanPeptide.com')
    expect(html.match(/viewBox="0 0 210 180"/g)).toHaveLength(3)
    expect(html.match(/data-download=/g)).toHaveLength(1)
    const tables = [...html.matchAll(/<tbody>(.*?)<\/tbody>/g)]
    expect(tables.map(match => [...match[1].matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(cell => cell[1])))
      .toEqual([
        ['−16.9%', '−14.9%', '−2.4%'],
        ['−22.5%', '−20.9%', '−2.4%'],
        ['−28.7%', '−23.7%', '−2.1%'],
      ])
  })
})
