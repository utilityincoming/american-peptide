import { describe, expect, it } from 'vitest'
import { connectedStudy, evidenceMap, savedStudies, studies } from './connected-citations'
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
    expect(studies.filter(s => s.comparator === 'Head-to-head').map(s => s.nct)).toEqual(['NCT05822830', 'NCT03987919'])
  })

  it('ignores titles, notes, partial identifiers and secondary publications', () => {
    expect(connectedStudy({ kind: 'article', value: '38858523' })).toBeUndefined()
    expect(connectedStudy({ kind: 'trial', value: '33567185' })).toBeUndefined()
    expect(connectedStudy({ kind: 'article', value: '335671850' })).toBeUndefined()
    expect(savedStudies([{ kind: 'note', title: 'STEP 1', note: 'NCT03548935', value: '33567185' }])).toEqual([])
  })
})

describe('workspace evidence map', () => {
  it('only includes supported saved studies, with one node per registration', () => {
    const paper = { kind: 'article' as const, value: '40353578', title: 'Saved article', note: '' }
    const { trials, compounds } = evidenceMap([
      paper,
      { ...paper, kind: 'trial', value: 'NCT05822830' },
      { ...paper, note: 'Another version' },
      { ...paper, kind: 'comparison', value: 'retatrutide,semaglutide' },
    ])
    expect(trials.map(t => t.name)).toEqual(['SURMOUNT-5'])
    expect(compounds).toEqual(['semaglutide', 'tirzepatide'])
  })

  it('leaves the map empty for unrelated publications and notes', () => {
    expect(evidenceMap([
      { kind: 'article', value: '38858523', title: 'Retatrutide', note: '' },
      { kind: 'note', value: '', title: 'STEP 1', note: '33567185' },
    ])).toEqual({ trials: [], compounds: [] })
  })

  it('keeps the active comparison between its two compounds’ placebo trials in any save order', () => {
    const entries = studies.map(s => ({ kind: 'trial' as const, value: s.nct, title: s.name, note: '' }))
    const map = evidenceMap(entries)
    expect(evidenceMap(entries.reverse())).toEqual(map)
    expect(map.trials.filter(t => ['33567185','40353578','35658024','37366315','43001755'].includes(t.pmid)).map(t => t.name)).toEqual(['STEP 1', 'SURMOUNT-5', 'SURMOUNT-1', 'Retatrutide phase 2', 'TRIUMPH-4'])
    expect(map.compounds).toEqual(['semaglutide', 'tirzepatide', 'retatrutide'])
  })
})

describe('expanded study coverage', () => {
  const entries = studies.map(s => ({ kind: 'article' as const, value: s.pmid, title: s.title, note: '' }))

  it('pairs each registration with a unique primary paper', () => {
    expect(new Set(studies.map(s => s.nct)).size).toBe(13)
    expect(new Set(studies.map(s => s.pmid)).size).toBe(13)
    for (const s of studies) {
      expect(connectedStudy({ kind: 'trial', value: s.nct })).toBe(s)
      if (s.secondary) expect(connectedStudy({ kind: 'article', value: s.secondary.pmid })).toBeUndefined()
    }
  })

  it('combines filters and retains both arms of shared trials', () => {
    const filters = { compound: 'tirzepatide', phase: '3', area: 'Diabetes' }
    const result = evidenceMap(entries, filters)
    expect(result.trials.map(t => t.name)).toEqual(['SURPASS-2'])
    expect(result.compounds).toEqual(['semaglutide', 'tirzepatide'])
    expect(evidenceMap(entries, { ...filters, phase: '2' }).trials).toEqual([])
    expect(evidenceMap(entries, { ...filters, compound: 'retatrutide', phase: '2' }).trials[0].pmid).toBe('37385280')
  })
})
