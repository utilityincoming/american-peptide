import { describe, expect, it } from 'vitest'
import { parseBenchNumber, parseBenchQuery, serializeBenchQuery } from './bench-calculator'
import { MCG_PER_MG, mgToMcg, mlToU100Units, reconstitute, solveWaterForDraw, u100Scale, u100UnitsToMl } from './reconstitution'

describe('bench calculator conversions', () => {
  it('round trips mass and U-100 volume', () => {
    expect(mgToMcg(2.5)).toBe(2500)
    expect(mgToMcg(2.5) / MCG_PER_MG).toBe(2.5)
    expect(mlToU100Units(0.125)).toBe(12.5)
    expect(u100UnitsToMl(mlToU100Units(0.125))).toBe(0.125)
  })

  it('round trips reverse and forward math with matching dose units', () => {
    for (const [vialAmount, dose] of [[5000, 250], [500, 25]]) {
      const waterMl = solveWaterForDraw(vialAmount, dose, 12.5)
      expect(waterMl).toBeCloseTo(2.5)
      expect(reconstitute({ vialAmount, dose, waterMl }).unitsPerInjection).toBeCloseTo(12.5)
    }
  })

  it('keeps zero, invalid, and overflowing arithmetic finite', () => {
    for (const waterMl of [0, -1, NaN, Infinity, Number.MIN_VALUE]) {
      const result = reconstitute({ vialAmount: 5000, dose: 250, waterMl })
      expect(result.unitsPerInjection).toBe(0)
      expect(Object.values(result).every(Number.isFinite)).toBe(true)
    }
    expect(solveWaterForDraw(5000, 0, 10)).toBe(0)
    expect(solveWaterForDraw(5000, Number.MIN_VALUE, 10)).toBe(0)
  })

  it('uses the smallest fitting barrel and flags the correct thresholds', () => {
    expect(u100Scale(0).warning).toBeNull()
    expect(u100Scale(4.999).warning).toBe('precision')
    expect(u100Scale(5).warning).toBeNull()
    expect(u100Scale(30).capacity).toBe(30)
    expect(u100Scale(30.01).capacity).toBe(50)
    expect(u100Scale(50.01).capacity).toBe(100)
    expect(u100Scale(100).warning).toBeNull()
    expect(u100Scale(100.01)).toMatchObject({ capacity: 100, fraction: 1, warning: 'overflow' })
    expect(u100Scale(NaN).fraction).toBe(0)
    expect(u100Scale(31, 30)).toMatchObject({ capacity: 30, fraction: 1, warning: 'overflow' })
    expect(u100Scale(25, 50)).toMatchObject({ capacity: 50, fraction: 0.5, warning: null })
    expect(u100Scale(0.5, 100)).toMatchObject({ capacity: 100, fraction: 0.005, warning: 'precision' })
  })
})

describe('bench query state', () => {
  it('round trips selected inputs without rounding their strings', () => {
    const state = { vial: '5.000', dose: '250.125', water: '2.0', compound: 'example', mw: 123.456 }
    expect(parseBenchQuery(serializeBenchQuery(state))).toEqual(state)
  })

  it('retains the preset alias and distinguishes absent from cleared fields', () => {
    expect(parseBenchQuery('?pep=example&water=&dose=0')).toEqual({ compound: 'example', water: '', dose: '' })
    expect(parseBenchQuery(serializeBenchQuery({ vial: '5', dose: '250', water: '' })).water).toBe('')
  })

  it.each(['0', '-1', 'NaN', 'Infinity', '1e200', '1e-200', '5mg', '9'.repeat(40)])(
    'rejects unsafe input %s', (input) => expect(parseBenchNumber(input)).toBe(0),
  )
})
