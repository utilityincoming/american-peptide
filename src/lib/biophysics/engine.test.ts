import { expect, it } from 'vitest'
import { massSpectrum, peakError, activeMass, saltShift } from './mass'
import { globalAlignment } from './alignment'
import { listedBackbone, solutionProfile } from './model'
import { analyticalQuery, writeQuery } from './query'
import { chargeAtPH, PKA } from '../peptide-properties'

it('adds terminal water exactly once, including sulfur and free amino acids', () => {
  const gly = massSpectrum('G')!
  expect(gly.formula).toBe('C2H5NO2')
  expect(gly.mass).toBeCloseTo(75.0320284, 6)
  expect(gly.average).toBeCloseTo(75.067, 3)
  expect(massSpectrum('GC')?.formula).toBe('C5H10N2O3S')
  expect(massSpectrum('')).toBeNull()
  expect(massSpectrum('AX')).toBeNull()
})
it('predicts desalted charge ladders and groups positional deletion isomers', () => {
  const model = massSpectrum('GAG')!
  expect(model.ions).toHaveLength(5)
  for (const ion of model.ions) {
    expect((ion.mz - 1.007276466621) * ion.z).toBeCloseTo(model.mass, 9)
    const missing = ion.deletions.find((d) => d.code === 'G')!
    expect(missing.sites).toEqual([1, 3])
    expect(missing.mz).toBeCloseTo(massSpectrum('AG')!.ions[ion.z - 1].mz, 8)
  }
  expect(massSpectrum('A')!.ions[0].deletions).toEqual([])
  expect(saltShift.HCl).toBeCloseTo(35.97668, 5)
})
it('checks signed mass errors and separately reported content fractions', () => {
  expect(peakError(999.99, 1000).ppm).toBeCloseTo(-10, 8)
  expect(activeMass(10, 95, 80)).toBeCloseTo(7.6)
  for (const x of [0, -1, 101, NaN, Infinity]) expect(activeMass(10, x, 80)).toBeNull()
})
it('solves the free glycine pI and samples a monotone curve on 141 points', () => {
  const model = solutionProfile('G', 7)
  expect(model.pi).toBeCloseTo((PKA.nTerm + PKA.cTerm) / 2, 6)
  const mixed = solutionProfile('GEDKR', 3)
  expect(Math.abs(chargeAtPH([...'GEDKR'], mixed.pi))).toBeLessThan(1e-8)
  expect(mixed.curve.map((pt) => pt.ph)).toEqual(Array.from({ length: 141 }, (_, i) => i / 10))
  mixed.curve.slice(1).forEach((pt, i) => expect(pt.charge).toBeLessThanOrEqual(mixed.curve[i].charge))
  expect(mixed.hydropathy).toHaveLength(5)
  expect(listedBackbone('A?G')).toBe('')
})
it('aligns globally with reproducible gap placement and conserved spans', () => {
  const exact = globalAlignment('WAG', 'WAG')
  expect(exact).toMatchObject({ identity: 100, score: 21, spans: [{ start: 1, end: 3 }] })
  const gap = globalAlignment('ACDG', 'ADG')
  expect(gap.left.replaceAll('·', '')).toBe('ACDG')
  expect(gap.right.replaceAll('·', '')).toBe('ADG')
  expect(gap.identity).toBe(75)
  expect(globalAlignment('I', 'L').marks).toBe(':')
  expect(globalAlignment('AAA', 'AA')).toEqual(globalAlignment('AAA', 'AA'))
  expect(globalAlignment('', '').identity).toBe(0)
  expect(globalAlignment('', 'G').score).toBe(-5)
})
it('round-trips share parameters while preserving unrelated fields', () => {
  const query = writeQuery('source=catalog', {
    ids: 'bpc-157,tb-500',
    ph: '6.3',
    peak: '500.23',
    unit: 'Da',
    z: '3',
    seq: 'GA',
  })
  expect(analyticalQuery(query)).toEqual({
    ids: ['bpc-157', 'tb-500'],
    ph: 6.3,
    peak: 500.23,
    neutral: true,
    z: 3,
    seq: 'GA',
  })
  expect(writeQuery(query, { peak: '' })).toContain('source=catalog')
  expect(analyticalQuery('?ph=99&peak=NaN&seq=GX&z=2.2')).toMatchObject({ ph: 7.4, peak: 0, seq: '', z: 1 })
})

it.each([
  ['AA','C6H12N2O3',160.084792],
  ['W','C11H12N2O2',204.089878],
  ['C','C3H7NO2S',121.019750],
])('reconstructs the independent neutral reference for %s',(seq,formula,expected)=>{
  expect(massSpectrum(seq as string)?.formula).toBe(formula)
  expect(massSpectrum(seq as string)?.mass).toBeCloseTo(expected as number,5)
})

it('keeps positional isomers and charge states independent of the salt assumption',()=>{
  const a=massSpectrum('AIL')!
  expect(a.mass).toBe(massSpectrum('ILA')!.mass)
  expect(a.ions[1].deletions[1].mz).toBe(a.ions[1].deletions[2].mz)
  expect(a.ions[1].mz).toBeLessThan(a.ions[0].mz)
  expect(saltShift.Acetate).toBeCloseTo(60.021129,5)
  expect(saltShift.TFA).toBeCloseTo(113.992864,5)
})

it('uses the same symmetric BLOSUM62 score in either order and rejects ambiguous substitutions',()=>{
  expect(globalAlignment('IVDE','LVE').score).toBe(globalAlignment('LVE','IVDE').score)
  expect(()=>globalAlignment('IX','IV')).toThrow()
  expect(globalAlignment('G','G')).toMatchObject({score:6,identity:100,spans:[]})
})
