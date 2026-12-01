import { describe, expect, it } from 'vitest'
import { barrelStart, barrelWidth, catalogStructure, massPosition, syringeTelemetry } from './peptide-visuals'
import { inspectSequence } from './sequence-visualizer'

describe('catalog telemetry', () => {
  it('keeps invalid mass distinct from a clipped endpoint', () => {
    for (const mass of [undefined, NaN, Infinity, 0, -1]) expect(massPosition(mass)).toBeNull()
    expect(massPosition(15)).toBe(0)
    expect(massPosition(1500)).toBeCloseTo(1 / 3)
    expect(massPosition(150001)).toBe(1)
  })

  it('classifies recorded chemistry before applying chain-length bins', () => {
    expect(catalogStructure({ sequence: 'A'.repeat(49) }).classification).toBe('short-peptide')
    expect(catalogStructure({ sequence: 'A'.repeat(50) }).classification).toBe('polypeptide')
    expect(catalogStructure({ sequence: 'AAA', syntheticFeatures: ['Fatty-acid acylation'] })).toMatchObject({ count: 3, classification: 'conjugate' })
    expect(catalogStructure({ components: ['a', 'b'] }).classification).toBeNull()
  })

  it('reports chemistry and hydropathy for each parsed residue, retaining unknowns', () => {
    expect(inspectSequence('GE?')?.residues.map(r => [r.category, r.hydropathy])).toEqual([
      ['special', -0.4], ['acidic', -3.5], ['unknown', null],
    ])
  })
})

describe('syringe telemetry', () => {
  it.each([30, 50, 100] as const)('places single-unit ticks across a %i-unit barrel', capacity => {
    const data = syringeTelemetry(capacity / 2, capacity)
    expect(data.ticks).toHaveLength(capacity + 1)
    expect(data.ticks[0].x).toBe(barrelStart)
    expect(data.ticks.at(-1)?.x).toBe(barrelStart + barrelWidth)
    expect(data.fillPercent).toBe(50)
  })

  it('distinguishes low volume, fractional graduation and overflow', () => {
    expect(syringeTelemetry(0.5)).toMatchObject({ warning: 'precision', betweenTicks: true })
    expect(syringeTelemetry(12.5).betweenTicks).toBe(true)
    expect(syringeTelemetry(0.1 * 100).betweenTicks).toBe(false)
    expect(syringeTelemetry(31, 30)).toMatchObject({ warning: 'overflow', betweenTicks: false, fillPercent: 100 })
    expect(syringeTelemetry(NaN).fillPercent).toBe(0)
  })
})
