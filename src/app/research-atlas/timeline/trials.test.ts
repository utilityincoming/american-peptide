import { describe, expect, it } from 'vitest'
import { trials, yearPosition } from './trials'

describe('Atlas trial chronology', () => {
  it('keeps the reviewed registry records distinct and ordered', () => {
    expect(trials).toHaveLength(13)
    expect(new Set(trials.map(t => t.nct)).size).toBe(trials.length)
    const starts = trials.map(t => t.start)
    expect(starts).toEqual([...starts].sort())
    for (const t of trials) {
      expect(yearPosition(t.start)).toBeLessThan(yearPosition(t.primary))
      expect(yearPosition(t.primary)).toBeLessThan(t.year + 1)
      expect(t.pmid).toMatch(/^\d+$/)
    }
  })

  it('preserves SUMMIT’s citation year separately from primary completion', () => {
    expect(trials.find(t => t.name === 'SUMMIT')).toMatchObject({
      nct: 'NCT04847557', primary: '2024-07-02', year: 2025, pmid: '39555826',
    })
    expect(yearPosition('2024-07-02')).toBe(2024.5)
  })
})
