import { expect, it } from 'vitest'
import { angularProjection, illustrativeTrace, integrateCut } from './monograph-plots'
import { formatFillPercent } from './peptide-visuals'

it('averages signed hydropathy at 100 degrees per residue', () => {
  expect(angularProjection(['I'])?.y).toBe(-4.5)
  expect(angularProjection(['R'])?.y).toBe(4.5)
  expect(angularProjection(['A','A'])?.moment).toBeCloseTo(1.8 * Math.cos(50 * Math.PI / 180))
  expect(angularProjection(Array(18).fill('A'))?.moment).toBeCloseTo(0)
  expect(angularProjection(['X'])).toBeNull()
  expect(angularProjection([])).toBeNull()
})

it('integrates target recovery and area purity over the selected bins', () => {
  expect(integrateCut([
    { bin: 90, target: 1, impurity: 4 },
    { bin: 100, target: 3, impurity: 1 },
  ], 5)).toEqual({ purity: 75, yield: 75 })
  const trace = illustrativeTrace(15)
  const narrow = integrateCut(trace, 10)
  const wide = integrateCut(trace, 100)
  expect(wide.yield).toBe(100)
  expect(narrow.yield).toBeLessThan(wide.yield)
  expect(narrow.purity).toBeGreaterThan(wide.purity)
  expect(integrateCut(illustrativeTrace(1), 100).purity).toBe(100)
  expect(integrateCut([], 10)).toEqual({ purity: 0, yield: 0 })
})

it('rounds compact display percentages and caps fill at capacity', () => {
  expect(formatFillPercent(100 / 3)).toBe('33.3%')
  expect(formatFillPercent(101)).toBe('100%')
})
