import { describe, expect, it } from 'vitest'
import { entries } from '../structures/models'
import { emptyView, readView } from './view'
import { identity, reviewBackup, importRecords, mergeRecords, parseTags, add, atlasItem, citation, decode, exportCollection, finding } from './collection'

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

  it('rebuilds metadata and labels for every single deposit and ordered pair, keeping annotations', () => {
    for (const a of entries) for (const b of entries) {
      const item = atlasItem(a === b ? [a.pdb] : [a.pdb, b.pdb])
      const original = [{ ...add([], item)[0], note: 'Keep', tags: ['check'], collection: 'Reading' }]
      const edited = [{ ...original[0], title: 'Wrong receptor', text: 'Wrong resolution',
        links: item.links.map(l => ({ ...l, title: 'Wrong PMID' })) }]
      expect(importRecords(exportCollection(edited, 'json'))).toEqual(original)
      expect(decode(JSON.stringify(edited))).toEqual(original)
    }
  })

  it('rejects conflicting kinds, destinations, papers, unknown or duplicate deposits', () => {
    const [item] = add([], atlasItem(['7XMR', '7XMS']))
    const backup = (record: unknown) => JSON.stringify({ version: 1, records: [item, record] })
    expect(() => importRecords(backup({ ...item, kind: 'Structure' }))).toThrow()
    for (const [from, to] of [['?ids=7XMR,7XMS', '?ids=7XMS,7XMR'], ['35739238', '34260945'],
      ['/7XMS', '/7XMR'], ['/7XMS', '/9XYZ']]) {
      const links = item.links.map(l => ({ ...l, url: l.url.replace(from, to) }))
      expect(() => importRecords(backup({ ...item, links }))).toThrow()
    }
  })

  it('distinguishes imported excerpts and answers from verified metadata', () => {
    for (const item of [citation(source), finding('Answer', [source])]) {
      const [record] = importRecords(exportCollection(add([], item), 'json'))
      expect(record.imported).toBe(true)
      expect(record.text).toBe(item.text)
      expect(record.links[0].title).toBe(source.url)
      expect(exportCollection([record], 'txt').includes('Imported text')).toBe(true)
    }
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

describe('workspace continuity', () => {
  it('restores valid tab filters and ignores invalid state', () => {
    const view = { query: 'two receptors', group: 'Reading', kind: 'Comparison' }
    expect(readView(JSON.stringify(view))).toEqual(view)
    expect(readView('bad')).toEqual(emptyView)
    expect(readView(JSON.stringify({ query: 1, group: {}, kind: 'Other' }))).toEqual(emptyView)
  })

  it('requires an explicit choice for each duplicate and updates annotations only', () => {
    const local = add(add([], citation(source)), atlasItem(['7XMR']))
      .map(item => ({ ...item, note: 'Local', tags: ['mine'], collection: 'Reading' }))
    const incoming = local.map(item => ({ ...item, note: 'Backup', tags: ['new'], collection: 'Review',
      saved: '2024-01-01', title: 'Wrong title', text: 'Wrong text' }))
    const [extra] = add([], atlasItem(['7FIM']))
    const file = [extra, ...incoming, incoming[0]]
    const { additions, conflicts } = reviewBackup(local, file)
    expect(additions).toEqual([extra])
    expect(conflicts).toHaveLength(2)
    expect(mergeRecords(local, file)).toEqual([extra, ...local])
    const next = mergeRecords(local, file, new Set([identity(local[1])]))
    expect(next).toEqual([extra, local[0], { ...local[1], note: 'Backup', tags: ['new'], collection: 'Review' }])
    expect(reviewBackup(next, file).conflicts).toHaveLength(1)
    expect(reviewBackup(local, local).conflicts).toHaveLength(0)
  })
})
