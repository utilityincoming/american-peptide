import { expect, it } from 'vitest'
import selected from './featured.json'
import snapshot from './index.json'
import { collection, options } from './collection'

it('includes each featured paper once and excludes unconfirmed compound matches', () => {
  expect(options).toHaveLength(22)
  const ids = new Set<string>()
  for (const { slug } of options) {
    const { featured, papers, layout } = collection(slug)
    expect(layout.points.length).toBeGreaterThan(0)
    expect(featured.pmid).toBe(selected[slug as keyof typeof selected])
    expect(papers.filter(p => p.pmid === featured.pmid)).toHaveLength(1)
    expect(new Set(papers.map(p => p.pmid)).size).toBe(papers.length)
    for (const paper of papers) {
      ids.add(paper.pmid)
      expect(paper.date).toMatch(/^\d{4}/)
      expect(paper.key).toMatch(/^\d{4}\/\d{2}\/\d{2}$/)
      expect(paper.key.slice(0, 4)).toBe(paper.date.slice(0, 4))
      expect(paper.journal).toBeTruthy()
      expect(paper.title).toBeTruthy()
      expect(paper.types).not.toContain('Retracted Publication')
    }
  }
  expect(Object.keys(snapshot)).toHaveLength(833)
  expect(ids.size).toBeLessThan(833)
  expect(collection('kpv').papers.some(p => p.pmid === '38041747')).toBe(false)
  expect(collection('tb-500').papers.some(p => p.pmid === '40681595')).toBe(false)
  expect(collection('liraglutide').featured.notices?.Correction).toBe('26746470')
  expect(collection('ghk-cu').papers.find(p => p.pmid === '38014118')?.types).toContain('Preprint')
  expect(collection('kpv').papers.find(p => p.pmid === '42585803')?.date).toBe('2026 Aug 9 (online)')
  expect(collection('invalid').slug).toBe('semaglutide')
})
