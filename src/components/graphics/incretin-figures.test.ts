import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getPeptideBySlug } from '@/lib/peptides'
import { incretins } from '@/lib/incretins'
import StructurePreview from '../StructurePreview'
import { VialHero } from './ResearchVial'
import { TrialCharts, Receptors } from './IncretinFigures'

describe('incretin illustrations', () => {
  it.each(incretins)('renders labelled, compact SVGs and a populated dialog for $slug', compound => {
    const peptide = getPeptideBySlug(compound.slug)!
    const card = renderToStaticMarkup(createElement(StructurePreview, {
      name: peptide.name, peptide, inlineOnly: true, cid: peptide.pubchemCid,
      formula: peptide.molecularFormula, molecularWeight: peptide.molecularWeight,
    }))
    expect(card.split('<dialog')[1]).toContain(`<title>${compound.name} 2D structure</title>`)
    const html = card + renderToStaticMarkup(createElement(VialHero, { compound }))
      + renderToStaticMarkup(createElement(Receptors, { compound }))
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

  it('keeps cited endpoints in the text table including the registered TRIUMPH-4 placebo', () => {
    const table = renderToStaticMarkup(createElement(TrialCharts)).split('<tbody>')[1].split('</tbody>')[0]
    expect(table.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim())
      .toBe('STEP-1 Treatment-regimen estimand 68 −14.9% −2.4% SURMOUNT-1 Efficacy estimand 72 −22.5% −2.4% TRIUMPH-4 Efficacy estimand 68 −28.7% −2.1%')
  })
})
