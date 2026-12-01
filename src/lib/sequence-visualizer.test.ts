import { describe, expect, it } from 'vitest'
import { classifyResidue, inspectSequence } from './sequence-visualizer'
import { chargeAtPH } from './peptide-properties'

describe('sequence inspection', () => {
  it.each([
    ['AVILMFYW', 'hydrophobic'],
    ['STNQC', 'polar'],
    ['KRH', 'basic'],
    ['DE', 'acidic'],
    ['GP', 'special'],
    ['XBZ?', 'unknown'],
  ])('classifies %s as %s', (codes, expected) => {
    expect(Array.from(codes, classifyResidue)).toEqual(Array(codes.length).fill(expected))
  })

  it('parses wrapped FASTA, whitespace, and monoisotopic residue readouts', () => {
    const chain = inspectSequence('> fixture header\n  AV \nK S ')
    expect(chain?.rawCopy).toBe('AVKS')
    expect(chain?.threeCopy).toBe('Ala-Val-Lys-Ser')
    expect(chain?.hydrophobicRatio).toBe(0.5)
    expect(chain?.residues[0]).toMatchObject({ name: 'Alanine', three: 'Ala', mass: 71.03711 })
    expect(inspectSequence('ALA SER GLY')?.rawCopy).toBe('ASG')
  })

  it('preserves terminal caps in formatted notation and accounts for them in charge', () => {
    const chain = inspectSequence(' Ac - Glu - Lys - NH2 ')
    expect(chain).toMatchObject({ nCap: 'Ac', cCap: 'NH2', rawCopy: 'EK', threeCopy: 'Ac-Glu-Lys-NH2' })
    expect(chain?.charge).toBe(chargeAtPH(['E', 'K'], 7.4, { acetylN: true, amideC: true }))
  })

  it('retains unknown and modified positions instead of silently dropping them', () => {
    const chain = inspectSequence('Ac-Ala-X-D-2-Nal-Ser-NH2')
    expect(chain?.residues.map(({ label }) => label)).toEqual(['A', 'X', 'D-2-Nal', 'S'])
    expect(chain).toMatchObject({ charge: null, threeCopy: null, hydrophobicRatio: null })
    expect(inspectSequence('Aib')?.residues).toHaveLength(1)
    expect(inspectSequence('GX? A')?.residues.map(({ label }) => label)).toEqual(['G', 'X', '?', 'A'])
  })

  it('shows an annotated cyclic backbone but withholds linear charge estimates', () => {
    expect(inspectSequence('ACG (cyclized)')).toMatchObject({ nonlinear: true, charge: null, rawCopy: 'ACG (cyclized)' })
    expect(inspectSequence('cyclo(Ala-Gly)')).toBeNull()
    expect(inspectSequence('A chain: ACG; B chain: WHT')).toBeNull()
    expect(inspectSequence('   ')).toBeNull()
    expect(inspectSequence()).toBeNull()
  })
})
