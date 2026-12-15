import { expect, it } from 'vitest'
import { collection, options } from './collection'

it('keeps featured papers separate and never assigns a date or study type by title', () => {
  expect(options).toHaveLength(22)
  const ids = new Set<string>()
  for (const { slug } of options) {
    const { featured, papers, layout } = collection(slug)
    expect(layout.points.length).toBeGreaterThan(0)
    expect(new Set([featured, ...papers].map(p => p.pmid)).size).toBe(papers.length + 1)
    for (const paper of [featured, ...papers]) {
      ids.add(paper.pmid)
      expect(paper.date).toMatch(/^\d{4}/)
      expect(paper.key).toMatch(/^\d{4}\/\d{2}\/\d{2}$/)
      expect(paper.title).toBeTruthy()
      expect(paper.types).not.toContain('Retracted Publication')
    }
  }
  expect(ids.size).toBe(833)
  expect(collection('ghk-cu').papers.find(p => p.pmid === '38014118')?.types).toContain('Preprint')
  expect(collection('kpv').papers.find(p => p.pmid === '42585803')?.date).toBe('2026 Aug 9 (online)')
  expect(collection('invalid').slug).toBe('semaglutide')
})
