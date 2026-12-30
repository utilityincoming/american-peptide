import { describe, expect, it } from 'vitest'
import { comparisons, connected, entries, pairHref, selectedPair, type Point } from './models'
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

describe('hormone–receptor comparison', () => {
  it('restores distinct supported pairs in the selected order', () => {
    for (const [a, first] of entries.entries()) for (const [b, second] of entries.entries()) {
      if (a === b) continue
      const url = new URL(pairHref([first.pdb, second.pdb]), 'https://americanpeptide.com')
      expect(selectedPair(url.search)).toEqual([a, b])
    }
    expect(selectedPair('?ids=retatrutide,semaglutide')).toEqual([2, 0])
    expect(selectedPair('?ids=8YW4,8YW5')).toEqual([4, 5])
    expect(selectedPair('?ids=tirzepatide,tirzepatide')).toEqual([0, 1])
    expect(selectedPair('?ids=unknown,retatrutide')).toEqual([0, 1])
  })

  it('keeps family presets, structure links and 2D map handoffs distinct', () => {
    for (const c of comparisons) {
      const indexes = selectedPair('?ids=' + c.pair.join(','))
      expect(indexes.map(i => entries[i].pdb)).toEqual(c.pair)
      for (const i of indexes) expect(entries[i].family).toBe(c.family)
    }
    const pair = selectedPair('?ids=melanotan-1,somatostatin')
    expect(pair.map(i => entries[i].slug)).toEqual(['melanotan-1', 'somatostatin'])
  })

  it('accepts only the configured ligand chain for short peptides', () => {
    const sst = entries.find(m => m.pdb === '7XMR')!
    const source = fixture(sst.pdb).split('\n').filter((_, i) => i < 15 || i > 28).join('\n')
    expect(() => parseTrace(source, sst)).toThrow()
    expect(parseTrace(source.replaceAll('ALA P', 'ALA L'), sst).peptide).toHaveLength(14)
  })

  it('retains two independent receptor copies even with identical residue numbers', () => {
    const growth = entries.find(m => m.pdb === '1HWG')!
    const lines = fixture(growth.pdb).split('\n')
    const ligand = lines.slice(29, 220).map(l => l.replace('ALA R', 'ALA A'))
    const domain = lines.slice(29, 224)
    const one = [lines[0], ...ligand, ...domain.map(l => l.replace('ALA R', 'ALA B'))]
    expect(() => parseTrace(one.join('\n'), growth)).toThrow()
    const both = [...one, ...domain.map(l => l.replace('ALA R', 'ALA C'))]
    const result = parseTrace(both.join('\n'), growth)
    expect(result.receptorSplit).toBe(195)
    expect(result.receptor).toHaveLength(390)
    expect(result.contacts[0].slice(0, 2).map(c => c.index)).toEqual([0, 195])
  })

  it('requires the right entry and both backbones', () => {
    expect(parseTrace(fixture(), entries[0]).peptide).toHaveLength(28)
    expect(() => parseTrace(fixture('7FIM'), entries[0])).toThrow()
    expect(() => parseTrace(fixture().replaceAll('ALA R', 'ALA X'), entries[0])).toThrow()
    expect(() => parseTrace(fixture().replace('0.000', '  NaN'), entries[0])).toThrow()
  })

  it('measures minimum heavy-atom separation before rounding and ignores hydrogen', () => {
    // Shift receptor atoms in y. The first oxygen lies at exactly the cutoff.
    const shifted = fixture().split('\n').map(line =>
      line[21] === 'R' ? line.slice(0, 38) + '   5.000' + line.slice(46) : line)
    const first = shifted.find(line => line[21] === 'R')!
    const extra = first.replace(' CA ', ' O  ').replace('5.000', '4.000').replace(/C$/, 'O')
    const hydrogen = extra.replace('4.000', '2.000').replace(/O$/, 'H')
    const parsed = parseTrace([...shifted, extra, hydrogen].join('\n'), entries[0])
    expect(parsed.contacts[0]).toEqual([{ index: 0, residue: 'ALA', distance: 4 }])
    expect(parsed.residues[0]).toBe('ALA')
    expect(parsed.receptorNames).toHaveLength(310)
    expect(parsed.receptorNames?.[5]).toBe('ALA')
    expect(parseTrace([...shifted, extra.replace('4.000', '4.001')].join('\n'), entries[0]).contacts[0]).toEqual([])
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
