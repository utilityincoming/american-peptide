import { describe, expect, it } from 'vitest'
import { entries, names } from './models'
import { citations, comparisonCSV } from './researchExport'
import { papers } from './timeline/records'

const models = entries.map(m => ({ ...m, name: names[m.slug], trace: null }))

describe('research export', () => {
  it('keeps the selected order and source identifiers for all 132 comparisons', () => {
    for (const a of models) for (const b of models) {
      if (a === b) continue
      const pair = [a, b]
      const lines = comparisonCSV(pair).trim().split('\r\n')
      expect(lines).toHaveLength(3)
      const bib = citations(pair, 'bib')
      const ris = citations(pair, 'ris')
      const count = a.pmid === b.pmid ? 1 : 2
      expect(bib.match(/@article/g)).toHaveLength(count)
      expect(ris.match(/TY  - JOUR/g)).toHaveLength(count)
      expect(ris.match(/ER  -/g)).toHaveLength(count)
      pair.forEach((m, i) => {
        const row = lines[i + 1].slice(1, -1).split('","')
        expect(row).toHaveLength(18)
        expect(row.slice(0, 4)).toEqual([i ? 'B' : 'A', m.pdb, m.name, m.receptor])
        expect(row[8]).toBe('')
        expect(row.slice(11, 16)).toEqual([m.released, papers[m.pmid].date, m.pmid, papers[m.pmid].doi, papers[m.pmid].title])
        for (const value of [m.pdb, m.pmid, papers[m.pmid].doi, papers[m.pmid].title]) {
          expect(bib.includes(value)).toBe(true)
          expect(ris.includes(value)).toBe(true)
        }
      })
    }
  })

  it('retains names, pagination, article identifiers and both shared deposits', () => {
    const growth = entries.filter(e => e.receptor === 'GHR')
    expect(citations(growth, 'bib').includes('Sundström, M. and Lundqvist, T. and Rödin, J.')).toBe(true)
    expect(citations(growth, 'ris').includes('SP  - 306\r\nEP  - 312')).toBe(true)
    const shared = entries.filter(e => e.slug === 'retatrutide').slice(0, 2)
    const ris = citations(shared, 'ris')
    expect(ris.match(/^AU  - /gm)).toHaveLength(10)
    expect(ris.includes('SP  - 77\r\nDO  - ')).toBe(true)
    expect(citations(shared, 'bib').includes('PMID 39019866. PDB 8YW3, 8YW4')).toBe(true)
  })
})
