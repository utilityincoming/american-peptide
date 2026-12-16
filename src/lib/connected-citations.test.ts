import { describe, expect, it } from 'vitest'
import { connectedStudy, savedStudies, studies } from './connected-citations'
import { analyses } from './estimands'
import { PEPTIDES } from './peptides'

describe('connected citations', () => {
  it.each([
    ['33567185', 'NCT03548935', 'STEP 1'],
    ['35658024', 'NCT04184622', 'SURMOUNT-1'],
    ['40353578', 'NCT05822830', 'SURMOUNT-5'],
    ['37366315', 'NCT04881760', 'Retatrutide phase 2'],
    ['43001755', 'NCT05931367', 'TRIUMPH-4'],
  ])('links publication %s and its registration once', (pmid, nct, name) => {
    const article = { kind: 'article' as const, value: pmid, title: 'Imported', note: '' }
    const trial = { ...article, kind: 'trial' as const, value: nct }
    expect(connectedStudy(article)?.name).toBe(name)
    expect(connectedStudy(trial)).toBe(connectedStudy(article))
    expect(savedStudies([trial, article, { ...article, note: 'Revision' }])).toEqual([connectedStudy(article)])
  })

  it('agrees with the monographs and isolates the direct comparison', () => {
    for (const [slug, analysis] of Object.entries(analyses)) {
      expect(connectedStudy({ kind: 'article', value: analysis.pmid })).toMatchObject({
        nct: analysis.nct, compounds: [slug], comparator: 'Placebo',
      })
    }
    for (const study of studies) {
      for (const slug of study.compounds) expect(PEPTIDES.some(p => p.slug === slug)).toBe(true)
    }
    expect(studies.filter(s => s.comparator === 'Head-to-head').map(s => s.nct)).toEqual(['NCT05822830'])
  })

  it('ignores titles, notes, partial identifiers and secondary publications', () => {
    expect(connectedStudy({ kind: 'article', value: '38858523' })).toBeUndefined()
    expect(connectedStudy({ kind: 'trial', value: '33567185' })).toBeUndefined()
    expect(connectedStudy({ kind: 'article', value: '335671850' })).toBeUndefined()
    expect(savedStudies([{ kind: 'note', title: 'STEP 1', note: 'NCT03548935', value: '33567185' }])).toEqual([])
  })
})
