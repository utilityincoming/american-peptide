import { expect, it } from 'vitest'
import { catalogEvidence, matchesEvidence } from './catalog-evidence'
import { catalogEntryHref, catalogReturnHref } from './catalog-return'
import { getCompoundRecord } from './compound-records'

const record = getCompoundRecord('semaglutide')!

it('uses the highest listed phase regardless of study order and combination phases', () => {
  const study = record.trials.items[0]
  const withPhases = (...phases: string[][]) => catalogEvidence({
    ...record,
    trials: { ...record.trials, items: phases.map(values => ({ ...study, phases: values })) },
  })
  expect(withPhases(['PHASE2', 'PHASE3'], ['NA'], ['PHASE1']).stage).toBe('3')
  expect(withPhases(['EARLY_PHASE1']).stage).toBe('early')
  expect(withPhases(['NA']).stage).toBe('unphased')
  expect(withPhases().stage).toBe('none')
})

it('distinguishes study records, citations and missing sources', () => {
  const both = catalogEvidence(record)
  expect(matchesEvidence(both, 'both', '4')).toBe(true)
  expect(matchesEvidence(both, 'both', '3')).toBe(false)
  const papers = { ...both, studies: 0, stage: 'none' as const }
  expect(matchesEvidence(papers, 'pubmed', 'none')).toBe(true)
  expect(matchesEvidence(papers, 'trials', null)).toBe(false)
  expect(matchesEvidence(papers, 'none', null)).toBe(false)
  expect(matchesEvidence({ ...papers, citations: 0 }, 'none', 'none')).toBe(true)
})

it('preserves research filters across monograph navigation', () => {
  const href = catalogEntryHref('retatrutide', '?evidence=both&phase=3&q=reta')
  expect(catalogReturnHref('retatrutide', new URL(href, 'https://example.org').search))
    .toBe('/catalog?q=reta&evidence=both&phase=3#result-retatrutide')
})
