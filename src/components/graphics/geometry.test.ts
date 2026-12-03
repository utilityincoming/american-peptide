import { describe, expect, it } from 'vitest'
import { sequenceRows, snapTick } from './geometry'

describe('scientific graphics coordinates', () => {
  it('centers coordinate bins on half pixels', () => {
    expect([0, 1, 4.9, -0.1].map(snapTick)).toEqual([0.5, 1.5, 4.5, -0.5])
  })
  it.each([0, 1, 16, 29, 70, 150])('preserves all %i residues in order', length => {
    const residues = Array.from({ length }, (_, i) => i)
    const rows = sequenceRows(residues)
    expect(rows.flat()).toEqual(residues)
    expect(rows.every(row => row.length <= 16)).toBe(true)
  })
  it('rejects invalid widths', () => expect(() => sequenceRows([], 0)).toThrow())
})
