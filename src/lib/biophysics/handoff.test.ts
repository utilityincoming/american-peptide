import { expect, it } from 'vitest'
import { massSpectrum } from './mass'
import { modifiedSolutionProfile } from './model'
import { catalogSequence, parseToolState, toolHref } from '../tool-handoff'

it('retains acetyl and amide atoms in intact and deletion ions', () => {
  const capped = massSpectrum('Ac-GA-NH2')!
  expect(capped.formula).toBe('C7H13N3O3')
  expect(capped.average).toBeCloseTo(187.199, 2)
  expect(capped.mass).toBeCloseTo(187.09569, 5)
  expect(capped.ions[4].deletions[0].mz).toBeCloseTo(massSpectrum('Ac-A-NH2')!.ions[4].mz, 9)
  expect(modifiedSolutionProfile('GA', 1, { acetylN: true, amideC: true }).pi).toBeNull()
})

it('preserves supported source notation and rejects unresolved modifications', () => {
  expect(catalogSequence('Ac-Gly-Ala-NH2')).toBe('Ac-GA-NH2')
  for (const raw of ['G-Aib-G', 'GA (cyclic)', 'GA-NHEt']) expect(catalogSequence(raw)).toBeUndefined()
})

it('round trips the analytical context through all destinations without rounding', () => {
  const state = { compound: 'example', seq: 'Ac-GA-NH2', mw: 187.199123456, salt: 'HCl', vial: 0.123456789 } as const
  for (const tool of ['coa', 'calculator', 'forge'] as const) {
    const url = new URL(toolHref(tool, state), 'https://example.org')
    expect(parseToolState(url.search)).toEqual(state)
  }
  expect(parseToolState('?seq=AX&mw=1e999&vial=-2&salt=constructor&compound=/')).toEqual({})
})
