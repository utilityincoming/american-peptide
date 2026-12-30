import { describe, expect, it } from 'vitest'
import { cellFor, fingerprint, siteHref } from './fingerprint'
import type { Trace } from './models'

function model(pdb: string, numbers: number[], contacts: number[], name = 'ALA') {
  const trace: Trace = {
    receptor: numbers.map(n => [0, 0, 0, n]),
    receptorNames: numbers.map(() => name),
    receptorSplit: numbers.length,
    peptide: [[0, 0, 0, 1], [1, 0, 0, 2]],
    residues: ['GLY', 'VAL'],
    contacts: [4, 3.25].map(distance => contacts.map(n => ({
      index: numbers.indexOf(n), residue: name, distance,
    }))),
  }
  return { pdb, trace }
}

describe('GLP-1R contact fingerprint', () => {
  const a = model('7KI0', [10, 20, 30, 40, 50], [30, 20, 10, 40])
  const b = model('7FIM', [5, 10, 20, 30, 40], [10, 20])
  const c = model('8YW3', [10, 20, 30], [10])

  it('matches author positions across offsets, counts once and keeps the nearest hit first', () => {
    const sites = fingerprint([c, model('7RBT', [80], [80]), b, a])
    expect(sites.map(s => [s.id, s.group])).toEqual([
      ['ALA-10', 'three'], ['ALA-20', 'two'], ['ALA-30', 'one'], ['ALA-40', 'incomplete'],
    ])
    expect(cellFor(sites[0], '7FIM')).toEqual({
      index: 1, hits: [{ ligand: 1, distance: 3.25 }, { ligand: 0, distance: 4 }],
    })
    expect(cellFor(sites[2], '8YW3')).toEqual({ index: 2, hits: [] })
    expect(cellFor(sites[3], '8YW3')).toBe(null)
  })

  it('keeps missing models and incompatible residue identities out of exclusive counts', () => {
    const absent = fingerprint([a, b, { pdb: '8YW3', trace: null }])
    expect(absent.every(s => s.group === 'incomplete')).toBe(true)
    const conflict = fingerprint([a, b, model('8YW3', [10], [10], 'VAL')])
    expect(conflict.every(s => s.group === 'incomplete')).toBe(true)
    expect(conflict.filter(s => s.label.endsWith(' 10'))).toHaveLength(2)
    expect(fingerprint([])).toEqual([])
  })

  it('preserves lane order and opens a third structure in B with the selected site', () => {
    const [site] = fingerprint([a, b, c])
    const ids = ['7FIM', '7KI0']
    expect(siteHref(ids, '7FIM', site)).toBe('/research-atlas/structures?ids=7FIM,7KI0&site=ALA-10')
    expect(siteHref(ids, '8YW3', site)).toBe('/research-atlas/structures?ids=7FIM,8YW3&site=ALA-10')
  })
})
