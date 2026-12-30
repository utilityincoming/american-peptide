import { describe, expect, it } from 'vitest'
import { connected, entries, pairHref, selectedPair, type Point } from './models'
import { parseTrace } from './coordinates'
import { frame, project } from './projection'

function fixture(id = '7KI0') {
  function atom(chain: string, i: number) {
    const x = (i * 3.8).toFixed(3).padStart(8)
    return 'ATOM      1  CA  ALA ' + chain + String(i).padStart(4) + '    ' + x + '   0.000   0.000  1.00 20.00           C'
  }
  return ['HEADER'.padEnd(62) + id,
    ...Array.from({ length: 28 }, (_, i) => atom('P', i)),
    ...Array.from({ length: 310 }, (_, i) => atom('R', i)),
  ].join('\n')
}

describe('incretin comparison', () => {
  it('restores distinct supported pairs in the selected order', () => {
    for (const [a, first] of entries.entries()) for (const [b, second] of entries.entries()) {
      if (a === b) continue
      const url = new URL(pairHref([first.slug, second.slug]), 'https://americanpeptide.com')
      expect(selectedPair(url.search)).toEqual([a, b])
    }
    expect(selectedPair('?ids=tirzepatide,tirzepatide')).toEqual([0, 1])
    expect(selectedPair('?ids=unknown,retatrutide')).toEqual([0, 1])
  })

  it('requires the right entry and both backbones', () => {
    expect(parseTrace(fixture(), entries[0]).peptide).toHaveLength(28)
    expect(() => parseTrace(fixture('7FIM'), entries[0])).toThrow()
    expect(() => parseTrace(fixture().replaceAll('ALA R', 'ALA X'), entries[0])).toThrow()
    expect(() => parseTrace(fixture().replace('0.000', '  NaN'), entries[0])).toThrow()
  })

  it('leaves numbering and spatial gaps open', () => {
    const first: Point = [0, 0, 0, 1]
    expect(connected(first, [3.8, 0, 0, 2])).toBe(true)
    expect(connected(first, [3.8, 0, 0, 3])).toBe(false)
    expect(connected(first, [8, 0, 0, 2])).toBe(false)
  })

  it('keeps the peptide in frame and rotates depth into view', () => {
    const view = frame(parseTrace(fixture(), entries[0]), true)
    expect(view.receptor).toHaveLength(0)
    const p = view.peptide[0]
    expect(project(p, 0, 0, 144 / view.radius).y).toBe(304)
    expect(project(p, 0, 90, 144 / view.radius).y).toBe(160)
    expect(project([0, 0, 4], 90, 0, 2).x).toBe(208)
  })
})
