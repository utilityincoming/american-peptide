import { describe, expect, it } from 'vitest'
import { entries, pairHref, selectedPair } from '../models'
import { browseHref, browseView, empty, fingerprintHref, results, toggle } from './discovery'

const ids = (query: string) => results(empty, query).map(e => e.pdb)

describe('structure discovery', () => {
  it('finds every accession and all deposits from the same paper', () => {
    for (const entry of entries) {
      expect(ids('PDB: ' + entry.pdb.toLowerCase())).toEqual([entry.pdb])
      expect(ids('PMID ' + entry.pmid)).toEqual(entries.filter(e => e.pmid === entry.pmid).map(e => e.pdb))
    }
    expect(ids('retatrutide glp1r')).toEqual(['8YW3'])
    expect(ids('TIRZEPATIDE  GIPR')).toEqual(['7RBT'])
    expect(ids('NDP-α-MSH')).toEqual(['7F4H', '7PIV'])
    expect(ids('melanotan-1 MC4R')).toEqual(['7PIV'])
    expect(ids('hGH')).toEqual(['3HHR', '1HWG'])
    expect(ids('SST-14')).toEqual(['7XMR', '7XMS'])
    expect(ids('no match')).toEqual([])
  })

  it('intersects filters and treats the resolution ceiling as inclusive', () => {
    expect(results(empty, '')).toHaveLength(12)
    expect(results({ ...empty, method: 'X-ray' }, '')).toHaveLength(2)
    expect(results({ ...empty, resolution: '2.50' }, '').map(e => e.pdb)).toEqual(['7KI0', '1HWG'])
    const filters = { family: 'Incretins', method: 'Cryo-EM', resolution: '3.00', year: '2024' }
    expect(results(filters, 'retatrutide').map(e => e.pdb)).toEqual(['8YW3', '8YW5'])
    expect(results(filters, 'GIPR')).toEqual([])
    const view = browseView(new URL(browseHref(filters, ['7KI0']), 'https://americanpeptide.com').search)
    expect(view).toEqual({ filters, ids: ['7KI0'] })
  })

  it('keeps distinct selections in click order for every possible comparison', () => {
    for (const [a, first] of entries.entries()) for (const [b, second] of entries.entries()) {
      if (a === b) continue
      const pair = toggle(toggle([], first.pdb), second.pdb)
      const { ids } = browseView(new URL(browseHref(empty, pair), 'https://americanpeptide.com').search)
      expect(selectedPair(new URL(pairHref(ids), 'https://americanpeptide.com').search)).toEqual([a, b])
      expect(toggle(ids, first.pdb)).toEqual([second.pdb])
    }
    expect(toggle(['7XMR', '7XMS'], '3HHR')).toEqual(['7XMR', '7XMS'])
    expect(browseView('?family=bad&year=0&ids=unknown,7xmr,7XMR,3HHR,7KI0')).toEqual({
      filters: empty, ids: ['7XMR', '3HHR'],
    })
  })

  it('links only supported deposits to the GLP-1R fingerprint', () => {
    expect(entries.filter(fingerprintHref).map(e => e.pdb)).toEqual(['7KI0', '7FIM', '8YW3'])
    for (const entry of entries) {
      const link = fingerprintHref(entry)
      if (!link) continue
      const url = new URL(link, 'https://americanpeptide.com')
      const [a, b] = selectedPair(url.search)
      expect(entries[a]).toBe(entry)
      expect(entries[b].receptor).toBe('GLP-1R')
      expect(url.hash).toBe('#fingerprint')
    }
  })
})
