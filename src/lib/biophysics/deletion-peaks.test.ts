import { expect, it } from 'vitest'
import { deletionPeaks, massSpectrum } from './mass'

it('maps capped backbone sites to the same isobaric deletion across all five charges', () => {
  for (const ion of massSpectrum('Ac-LGIL-NH2')!.ions) {
    const peaks = deletionPeaks(ion)
    expect(peaks).toHaveLength(2)
    const [leucine, glycine] = peaks
    expect(leucine.sites).toEqual([{ position: 1, code: 'L' }, { position: 3, code: 'I' }, { position: 4, code: 'L' }])
    expect(leucine.loss).toBeCloseTo(113.084064, 6)
    expect(glycine.loss).toBeCloseTo(57.021464, 6)
    for (const peak of peaks) {
      expect(peak.shift).toBeCloseTo(-peak.loss / ion.z, 10)
      expect(peak.mz).toBeCloseTo(ion.mz + peak.shift, 10)
    }
  }
})

it('has no deletion assignment for a one-residue backbone', () => {
  expect(deletionPeaks(massSpectrum('G')!.ions[0])).toEqual([])
})
