import { describe, expect, it } from 'vitest'
import { compareTrials, comparisonFrom, compounds, trials, yearPosition } from './trials'

describe('Atlas trial chronology', () => {
  it('keeps the reviewed registry records distinct and ordered', () => {
    expect(trials).toHaveLength(28)
    expect(new Set(trials.map(t => t.nct)).size).toBe(trials.length)
    const starts = trials.map(t => t.start)
    expect(starts).toEqual([...starts].sort())
    for (const t of trials) {
      expect(yearPosition(t.start)).toBeLessThan(yearPosition(t.primary))
      expect(yearPosition(t.primary)).toBeLessThan(t.year + 1)
      expect(t.citation.startsWith(String(t.year) + ' ')).toBe(true)
      expect(t.endpoint.trim()).not.toBe('')
      expect(t.context.trim()).not.toBe('')
      expect(t.limitation.trim()).not.toBe('')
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

describe('Atlas evidence comparison', () => {
  it('groups direct comparisons once and keeps each group chronological', () => {
    const { shared, first, second } = compareTrials('semaglutide', 'tirzepatide', '')
    expect(shared.map(t => t.name)).toEqual(['SURPASS-2', 'SURMOUNT-5'])
    expect(first).toHaveLength(11)
    expect(second).toHaveLength(10)
    expect(compareTrials('tirzepatide', 'semaglutide', '')).toEqual({ shared, first: second, second: first })
  })

  it('covers the selected pair exactly once at each phase', () => {
    for (const left of compounds) {
      for (const right of compounds.filter(c => c !== left)) {
        for (const phase of ['', '2', '3']) {
          const { shared, first, second } = compareTrials(left, right, phase)
          const expected = trials.filter(t => (!phase || phase === t.phase) && t.compounds.some(c => c === left || c === right))
          expect([...shared, ...first, ...second].map(t => t.nct).sort()).toEqual(expected.map(t => t.nct).sort())
          expect(shared.every(t => t.compounds.includes(left) && t.compounds.includes(right))).toBe(true)
        }
      }
    }
  })

  it('validates shared URLs and rejects duplicate or unknown compounds', () => {
    for (const value of ['semaglutide', 'unknown,tirzepatide', 'retatrutide,retatrutide', compounds.join(',')]) {
      expect(comparisonFrom('?compare=' + value)).toBeNull()
    }
    expect(comparisonFrom('?compare=retatrutide%2Csemaglutide&phase=2')).toEqual({
      left: 'retatrutide', right: 'semaglutide', phase: '2',
    })
    expect(comparisonFrom('?compare=retatrutide,semaglutide&phase=9')?.phase).toBe('')
  })
})
