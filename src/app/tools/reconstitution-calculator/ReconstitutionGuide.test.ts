import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { reconstitute, mgToMcg } from '@/lib/reconstitution'
import ReconstitutionGuide, { concentration, dilution } from './ReconstitutionGuide'

describe('reconstitution guide', () => {
  it('matches the calculator for every table cell', () => {
    for (const mg of [5, 10, 15])
      for (const ml of [1, 2, 3]) {
        const { concentrationPerMl } = reconstitute({ vialAmount: mgToMcg(mg), dose: 1, waterMl: ml })
        expect(Number(concentration(mg, ml))).toBeCloseTo(concentrationPerMl / 1000, 2)
      }
  })

  it('conserves mass and volume in a dilution', () => {
    const { stockMl, diluentMl } = dilution(5, 1, 1)
    expect(stockMl).toBe(0.2)
    expect(diluentMl).toBe(0.8)
    expect(stockMl * 5).toBeCloseTo(1)
  })

  it('tells people with a prescription not to use it for dosing', () => {
    const html = renderToStaticMarkup(createElement(ReconstitutionGuide))
    expect(html).toContain('Don’t use this page to work out a dose')
    expect(html).toContain('https://www.fda.gov/')
  })
})
