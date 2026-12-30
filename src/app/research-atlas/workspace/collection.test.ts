import { describe, expect, it } from 'vitest'
import { entries } from '../structures/models'
import { importRecords, mergeRecords, parseTags, add, atlasItem, citation, decode, exportCollection, finding } from './collection'

const source = { title: 'Study', passage: 'Excerpt', label: 'Summary', models: [],
  url: '/catalog/retatrutide#record-review', pmid: '39019866' }

describe('local research collection', () => {
  it('preserves comparison order and deduplicates shared papers', () => {
    for (const a of entries) {
      expect(atlasItem([a.pdb]).links[0].url.includes('?pdb=' + a.pdb)).toBe(true)
      for (const b of entries) {
        if (a === b) continue
        const item = atlasItem([a.pdb, b.pdb])
        expect(item.links[0].url).toBe('/research-atlas/structures?ids=' + a.pdb + ',' + b.pdb)
        expect(item.links).toHaveLength(a.pmid === b.pmid ? 4 : 5)
        const list = add([], item)
        expect(add(list, item)).toBe(list)
        expect(add(list, atlasItem([b.pdb, a.pdb]))).toHaveLength(2)
      }
    }
  })

  it('exports findings as plain text with their source records and absolute links', () => {
    const item = finding('[test](javascript:bad)', [source, source])
    expect(item.links).toHaveLength(2)
    const saved = add(add([], item), citation(source))
    expect(decode(JSON.stringify(saved))).toEqual(saved)
    const text = exportCollection(saved, 'txt')
    expect(text.includes('https://americanpeptide.com/catalog/retatrutide#record-review')).toBe(true)
    expect(text.includes('https://pubmed.ncbi.nlm.nih.gov/39019866/')).toBe(true)
    expect(JSON.parse(exportCollection(saved, 'json')).records[1].text).toBe(item.text)
  })

  it('rejects damaged storage and untrusted navigation targets', () => {
    expect(decode(null)).toEqual([])
    expect(() => decode('broken')).toThrow()
    for (const url of ['javascript:bad', '//external.example', 'https://www.rcsb.org.example/', '/catalog\\outside']) {
      expect(() => decode(JSON.stringify(add([], citation({ ...source, url }))))).toThrow()
    }
  })
})

describe('workspace backups', () => {
  it('restores version 1 exports, keeping local notes and deduplicating repeated imports', () => {
    const original = add([], atlasItem(['8YW4', '8YW5']))
    const legacy = importRecords(exportCollection(original, 'json'))
    expect(legacy).toEqual(original)
    const updated = [{ ...original[0], collection: 'Reading', note: 'First line\nSecond line', tags: parseTags('Paper, paper, Cryo-EM') }]
    expect(updated[0].tags).toEqual(['paper', 'cryo-em'])
    expect(importRecords(exportCollection(updated, 'json'))).toEqual(updated)
    expect(exportCollection(updated, 'txt').includes('First line\nSecond line')).toBe(true)
    expect(mergeRecords(updated, legacy)).toEqual(updated)
    expect(mergeRecords([], [...legacy, ...legacy])).toEqual(original)
  })

  it('rejects the whole file for invalid destinations, annotations or versions', () => {
    const records = add([], citation(source))
    const backup = (url: string, tags: unknown = []) => JSON.stringify({ version: 1, records: [
      ...records, { ...records[0], tags, links: [{ url, title: 'Test' }] },
    ] })
    for (const url of ['javascript:bad', 'https://americanpeptide.com/research?q=auto', '//example.org/', '/catalog/../api/chat']) {
      expect(() => importRecords(backup(url))).toThrow()
    }
    expect(() => importRecords(backup('/catalog/retatrutide', [42]))).toThrow()
    expect(() => importRecords(JSON.stringify({ version: 2, records }))).toThrow()
  })
})
