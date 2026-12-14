import { describe, expect, it } from 'vitest'
import { PEPTIDES } from '@/lib/peptides'
import { GET } from './route'

describe('GET /api/search-index', () => {
  it('serves one slim card per catalog entry, without monograph text', async () => {
    const res = GET()
    expect(res.headers.get('cache-control')).toContain('public')
    const cards = (await res.json()) as Record<string, unknown>[]
    expect(cards.map((c) => c.slug)).toEqual(PEPTIDES.map((p) => p.slug))
    const semaglutide = cards.find(card => card.slug === 'semaglutide')
    expect(semaglutide?.topics).toContain('GLP-1R')
    expect(semaglutide?.topics).toContain('Weight Loss & Metabolic Health')
    for (const card of cards) {
      expect(card).not.toHaveProperty('description')
      expect(card).not.toHaveProperty('faqs')
    }
  })
})
