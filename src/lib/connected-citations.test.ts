import { describe, expect, it } from 'vitest'
import { connectedStudy, evidenceMap, savedStudies, studies } from './connected-citations'
import { analyses } from './estimands'
import { PEPTIDES } from './peptides'
import { networkId, networkStudies } from './network-studies'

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
    expect(map.compounds).toEqual(['semaglutide', 'tirzepatide', 'retatrutide', 'teriparatide', 'octreotide', 'lanreotide', 'angiotensin-ii', 'terlipressin', 'degarelix', 'leuprolide'])
  })
})

// Reviewed ClinicalTrials.gov references matched to PubMed by PMID and DOI.
// Trial name, registry ID, primary PMID, linked secondary PMID (if present).
const reviewed = [
  ['STEP 1', 'NCT03548935', '33567185', ''],
  ['STEP 2', 'NCT03552757', '33667417', ''],
  ['STEP 3', 'NCT03611582', '33625476', ''],
  ['SELECT', 'NCT03574597', '37952131', '38796653'],
  ['FLOW', 'NCT03819153', '38785209', ''],
  ['SURMOUNT-5', 'NCT05822830', '40353578', ''],
  ['SURPASS-2', 'NCT03987919', '34170647', ''],
  ['SURMOUNT-1', 'NCT04184622', '35658024', ''],
  ['SURMOUNT-2', 'NCT04657003', '37385275', ''],
  ['SUMMIT', 'NCT04847557', '39555826', '39551891'],
  ['Retatrutide phase 2', 'NCT04881760', '37366315', ''],
  ['Retatrutide T2D', 'NCT04867785', '37385280', ''],
  ['TRIUMPH-4', 'NCT05931367', '43001755', ''],
  ['STEP 4', 'NCT03548987', '33755728', ''],
  ['STEP 5', 'NCT03693430', '36216945', ''],
  ['STEP 8', 'NCT04074161', '35015037', ''],
  ['STEP TEENS', 'NCT04102189', '36322838', ''],
  ['STEP-HFpEF', 'NCT04788511', '37622681', ''],
  ['STEP-HFpEF DM', 'NCT04916470', '38587233', ''],
  ['SURPASS-1', 'NCT03954834', '34186022', ''],
  ['SURPASS-3', 'NCT03882970', '34370970', '35468325'],
  ['SURPASS-4', 'NCT03730662', '34672967', '36152639'],
  ['SURPASS-5', 'NCT04039503', '35133415', ''],
  ['SURPASS-6', 'NCT04537923', '37786396', ''],
  ['SURMOUNT-3', 'NCT04657016', '37840095', ''],
  ['SURMOUNT-4', 'NCT04660643', '38078870', '41284285'],
  ['TRANSCEND-T2D-1', 'NCT06354660', '42250575', ''],
  ['TRIUMPH-1', 'NCT05929066', '42814954', ''],
  ['ACTIVE', 'NCT01343004', '27533157', ''],
  ['VERO', 'NCT01709110', '29129436', ''],
  ['PROMID', 'NCT00171873', '19704057', ''],
  ['CLARINET', 'NCT00353496', '25014687', ''],
  ['NETTER-1', 'NCT01578239', '28076709', ''],
  ['ATHOS-3', 'NCT02338843', '28528561', ''],
  ['CONFIRM', 'NCT02770716', '33657294', ''],
  ['CS21', 'NCT00295750', '19035858', ''],
  ['PRONOUNCE', 'NCT02663908', '34459214', ''],
] as const

describe('expanded study coverage', () => {
  const entries = studies.map(s => ({ kind: 'article' as const, value: s.pmid, title: s.title, note: '' }))

  it.each(reviewed)('keeps the reviewed paper roles for %s', (name, nct, pmid, secondary) => {
    const study = connectedStudy({ kind: 'trial', value: nct })
    expect(study).toMatchObject({ name, pmid })
    expect(study?.secondary?.pmid ?? '').toBe(secondary)
  })

  it('never counts a linked secondary publication twice', () => {
    const ids = studies.flatMap(s => s.secondary ? [s.pmid, s.secondary.pmid] : [s.pmid])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('pairs each registration with a unique primary paper', () => {
    expect(new Set(studies.map(s => s.nct)).size).toBe(reviewed.length)
    expect(new Set(studies.map(s => s.pmid)).size).toBe(reviewed.length)
    for (const s of studies) {
      expect(connectedStudy({ kind: 'trial', value: s.nct })).toBe(s)
      if (s.secondary) expect(connectedStudy({ kind: 'article', value: s.secondary.pmid })).toBeUndefined()
    }
  })

  it('keeps distinct studies of the same compound and deduplicates registry saves', () => {
    const map = evidenceMap([...entries, { kind: 'trial', value: 'NCT01343004', title: 'ACTIVE', note: '' }],
      { compound: 'teriparatide', area: 'Bone health', phase: '' })
    expect(map.trials.map(t => t.name)).toEqual(['ACTIVE', 'VERO'])
    expect(map.compounds).toEqual(['teriparatide'])
    expect(evidenceMap(entries, { compound: '', area: 'Bone health', phase: '4' }).trials.map(t => t.name)).toEqual(['VERO'])
  })

  it('combines filters and retains both arms of shared trials', () => {
    const filters = { compound: 'tirzepatide', phase: '3', area: 'Diabetes' }
    const result = evidenceMap(entries, filters)
    expect(result.trials.map(t => t.name)).toEqual(['SURPASS-2', 'SURPASS-1', 'SURPASS-3', 'SURPASS-4', 'SURPASS-5', 'SURPASS-6'])
    expect(result.compounds).toEqual(['semaglutide', 'tirzepatide'])
    expect(evidenceMap(entries, { ...filters, phase: '2' }).trials).toEqual([])
    expect(evidenceMap(entries, { ...filters, compound: 'retatrutide', phase: '2' }).trials[0].pmid).toBe('37385280')
  })
})

describe('research network records', () => {
  it('carries the Atlas 3.9 record fields on every entry', () => {
    for (const record of networkStudies) {
      expect(['Human', 'Review']).toContain(record.setting)
      expect(['Established', 'Proposed', 'Unresolved']).toContain(record.mechanism.status)
      // A mechanism label names the one compound it describes, and that compound is in the record.
      expect(record.compounds).toContain(record.mechanism.compound)
      expect(record.outcome.quote.length).toBeGreaterThan(40)
      expect(record.outcome.comparison.length).toBeGreaterThan(10)
      if (record.kind === 'review') expect(record.outcome.result).toBe('pooled')
      else expect(record.outcome.result).not.toBe('pooled')
      expect(record.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(record.context.length).toBeGreaterThan(20)
      expect(record.pmid).toMatch(/^\d{6,9}$/)
      if (record.nct) expect(record.nct).toMatch(/^NCT\d{8}$/)
      for (const slug of record.compounds) expect(PEPTIDES.some(p => p.slug === slug)).toBe(true)
    }
    expect(new Set(networkStudies.map(networkId)).size).toBe(networkStudies.length)
  })

  it('never lets a two-compound record describe its comparator with the treatment mechanism', () => {
    const shared = networkStudies.filter(record => record.compounds.length > 1)
    expect(shared.map(record => [record.name, record.mechanism.compound])).toEqual([['CS21', 'degarelix'], ['PRONOUNCE', 'degarelix']])
  })

  it('names the comparison where the mapped compound was the comparator', () => {
    expect(networkStudies.find(record => record.name === 'NETTER-1')?.outcome.comparison).toMatch(/Octreotide was the comparator/)
  })

  it('keeps reviews and pre-registration papers out of saved-study matching', () => {
    const outside = networkStudies.filter(record => !record.nct).map(record => record.pmid)
    expect(outside).toEqual(['11346808', '29801010', '34350976'])
    for (const pmid of outside) expect(connectedStudy({ kind: 'article', value: pmid })).toBeUndefined()
  })
})
