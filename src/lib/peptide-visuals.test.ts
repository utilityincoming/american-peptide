import { describe, expect, it } from 'vitest'
import { sequenceProfile, barrelStart, barrelWidth, catalogStructure, formatFillPercent, massPosition, massScaleLabel, structureGlyph, synthesisSchematic, syringeTelemetry } from './peptide-visuals'
import { getPeptideBySlug } from './peptides'
import { inspectSequence } from './sequence-visualizer'

describe('catalog telemetry', () => {
  it('keeps invalid mass distinct from a clipped endpoint', () => {
    for (const mass of [undefined, NaN, Infinity, 0, -1]) expect(massPosition(mass)).toBeNull()
    expect(massPosition(15)).toBe(0)
    expect(massPosition(150)).toBe(0)
    expect(massPosition(150000)).toBe(1)
    expect(massPosition(Math.sqrt(150 * 150000))).toBeCloseTo(0.5)
    expect(massPosition(1500)).toBeCloseTo(1 / 3)
    expect(massPosition(150001)).toBe(1)
  })

  it('classifies recorded chemistry before applying chain-length bins', () => {
    expect(catalogStructure({ sequence: 'A'.repeat(49) }).classification).toBe('short-peptide')
    expect(catalogStructure({ sequence: 'A'.repeat(50) }).classification).toBe('polypeptide')
    expect(catalogStructure({ sequence: 'AAA', syntheticFeatures: ['Fatty-acid acylation'] })).toMatchObject({ count: 3, classification: 'conjugate' })
    expect(catalogStructure({ components: ['a', 'b'] }).classification).toBeNull()
  })

  it('picks a motif glyph from the structural class', () => {
    expect(structureGlyph({ sequence: 'A', syntheticFeatures: ['Small molecule'] })).toBe('ring')
    expect(structureGlyph({ sequence: 'A'.repeat(15) })).toBe('chain')
    expect(structureGlyph({ sequence: 'A'.repeat(50) })).toBe('ribbon')
    expect(structureGlyph({ sequence: 'AAA', syntheticFeatures: ['Fatty-acid acylation'] })).toBe('conjugate')
    expect(structureGlyph({ syntheticFeatures: ['Monoclonal antibody'] })).toBe('antibody')
    expect(structureGlyph({ components: ['a', 'b'] })).toBeNull()
  })

  it('names the log scale without repeating the tick legend', () => {
    expect(massScaleLabel(4113.64)).toBe('Molecular weight 4,113.6 Da on 150 to 150,000 Da log scale')
    expect(massScaleLabel(undefined)).toContain('unavailable')
  })

  it('reports chemistry and hydropathy for each parsed residue, retaining unknowns', () => {
    expect(inspectSequence('GE?')?.residues.map(r => [r.category, r.hydropathy])).toEqual([
      ['special', -0.4], ['acidic', -3.5], ['unknown', null],
    ])
  })
})

describe('fill percentage', () => {
  it('rounds repeating binary fractions to one decimal percent', () => {
    expect(formatFillPercent(100 / 3)).toBe('33.3%')
    expect(formatFillPercent(50)).toBe('50%')
    expect(formatFillPercent(100)).toBe('100%')
    expect(formatFillPercent(0)).toBe('0%')
    expect(formatFillPercent(99.96)).toBe('100%')
    expect(formatFillPercent(-1)).toBe('—')
    expect(formatFillPercent(Number.NaN)).toBe('—')
  })
})

describe('synthesis schematic', () => {
  it('fills SPPS cycle count and reference mass for a short peptide', () => {
    const peptide = getPeptideBySlug('bpc-157')!
    const steps = synthesisSchematic(peptide)
    expect(steps.map((step) => step.title)).toEqual([
      'Spec & Salt Form',
      'SPPS Cycles 15',
      'Prep-HPLC Cut',
      'MS + Analytical HPLC COA',
    ])
    expect(steps[0].detail).toBe('15 residues')
    expect(steps[3].detail).toMatch(/Da$/)
  })

  it('keeps a small molecule off the SPPS title', () => {
    const steps = synthesisSchematic(getPeptideBySlug('5-amino-1mq')!)
    expect(steps.map((step) => step.title).join(' ')).not.toContain('SPPS')
    expect(steps).toHaveLength(4)
    expect(steps[3].detail).toMatch(/Da$/)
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

describe('comparison hydropathy profile', () => {
  it('keeps missing positions as gaps on a fixed vertical scale', () => {
    const profile = sequenceProfile('I?R')
    expect(profile).toMatchObject({ length: 3, min: -4.5, max: 4.5 })
    expect(profile.isolated).toHaveLength(2)
    expect(profile.path.trim()).toBe('M0.00 5.00  M100.00 45.00')
  })

  it('centers a single residue and omits fabricated values for missing data', () => {
    expect(sequenceProfile('G').isolated[0]?.x).toBe(50)
    expect(sequenceProfile('??')).toMatchObject({ min: null, max: null })
    expect(sequenceProfile().length).toBe(0)
    expect(sequenceProfile('GG').path).toContain('L100.00')
  })
})
