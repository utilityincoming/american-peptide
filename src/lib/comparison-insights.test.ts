import { expect, it } from 'vitest'
import { discoveryQuery, discoveryValues, matchesDiscovery } from './catalog-discovery'
import { comparisonInsights } from './comparison-insights'
import { getCompoundRecord } from './compound-records'
import { discoveryRecord } from './discovery-record'
import { evidenceSnapshot } from './evidence-snapshot'
import { LISTED_PEPTIDES } from './peptides'
import { RESEARCH_AREAS } from './research-areas'

it('distinguishes retrieval dates, verification and a field due for review', () => {
  const record = getCompoundRecord('semaglutide')!
  if (!('value' in record.compoundingStatus)) throw new Error('Expected a dated compounding record')
  const compoundingStatus = { ...record.compoundingStatus, asOf: '2026-09-02', reviewBy: '2026-11-01' }
  const snapshot = evidenceSnapshot({ ...record, compoundingStatus, pmids: { ...record.pmids, retrieved: '2026-01-02' } }, '2026-12-13')
  expect(snapshot.pubmed).toBe('2026-01-02')
  expect(snapshot.registry).toBe(record.trials.retrieved)
  expect(snapshot.verified).toBe(record.lastVerified)
  expect(snapshot.overdue).toEqual(['Compounding'])
})

it('keeps all six discovery filters and excludes unrelated parameters', () => {
  const params = new URLSearchParams('area=weight-loss&mechanism=GLP-1&fda=yes&evidence=both&phase=4&floor=clinical&utm_source=test&ids=abc')
  expect(discoveryQuery(params)).toBe('area=weight-loss&mechanism=GLP-1&fda=yes&evidence=both&phase=4&floor=clinical')
  const filters = discoveryValues(params, RESEARCH_AREAS)
  const matches = LISTED_PEPTIDES.filter(p => matchesDiscovery(discoveryRecord(p), filters))
  expect(matches.map(p => p.slug).sort()).toEqual(['liraglutide', 'semaglutide', 'tirzepatide'])
})

it('compares the full selection without treating a proposed receptor as established', () => {
  const trio = comparisonInsights(['semaglutide', 'tirzepatide', 'retatrutide'])
  expect(trio.shared).toEqual(['GLP-1R'])
  expect(trio.phases).toEqual(['Phase 3 · Retatrutide', 'Phase 4 · Semaglutide, Tirzepatide'])
  expect(comparisonInsights(['tesamorelin', 'sermorelin']).shared).toEqual(['GHRH receptor'])
  expect(comparisonInsights(['tesamorelin', 'cjc-1295-no-dac']).shared).toEqual([])
  expect(comparisonInsights(['cagrisema', 'semaglutide']).shared).toEqual(['GLP-1R'])
  expect(comparisonInsights(['cagrisema', 'tirzepatide']).shared).toEqual(['GLP-1R'])
  expect(comparisonInsights(['cagrilintide', 'pramlintide']).shared).toEqual(['Amylin receptor'])
  expect(comparisonInsights(['enicepatide', 'tirzepatide']).shared).toEqual(['GLP-1R', 'GIP-R'])
  expect(comparisonInsights(['enicepatide', 'semaglutide']).shared).toEqual(['GLP-1R'])
})

it('reports gaps for the affected compound only', () => {
  const { gaps } = comparisonInsights(['snap-8', 'semaglutide'])
  expect(gaps).toHaveLength(1)
  expect(gaps[0]).toMatch(/No PubMed citations or registered studies listed/)
})
