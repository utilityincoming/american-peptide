import { describe, expect, it } from 'vitest'
import { comparisonFor } from '../handoffs'
import { entries, selectedPair, timelinePath } from '../models'
import { datesFor, papers, records, stages, timelineHref, timelineView } from './records'

describe('structural evidence timeline', () => {
  it('accounts for every structure and counts a shared paper just once', () => {
    const view = timelineView('')
    expect(view.visible).toHaveLength(12)
    expect(view.groups).toHaveLength(9)
    expect(view.paperCount).toBe(Object.keys(papers).length)
    expect(view.groups.find(g => g[0].pmid === '39019866')?.map(r => r.pdb)).toEqual(['8YW3', '8YW4', '8YW5'])
    expect(view.groups.find(g => g[0].pmid === '35739238')?.map(r => r.pdb)).toEqual(['7XMR', '7XMS'])
    expect(timelineView('?by=released').groups).toHaveLength(12)
    expect(timelineView('?by=deposited').groups).toHaveLength(12)
  })

  it('keeps publication independent of archival dates and orders milestones by day', () => {
    for (const item of records) {
      expect(item.deposited <= item.released).toBe(true)
      expect(papers[item.pmid].doi.startsWith('10.')).toBe(true)
      const dates = datesFor(item)
      expect(dates.map(d => d.day)).toEqual(dates.map(d => d.day).sort((a, b) => a - b))
      for (const { day, date } of dates) expect(new Date(day * 86400000).toISOString().slice(0, 10)).toBe(date)
    }
    expect(datesFor(timelineView('?pdb=3HHR').selected).map(d => d.stage)).toEqual(['published', 'deposited', 'released'])
    expect(datesFor(timelineView('?pdb=7KI0').selected).map(d => d.stage)).toEqual(['deposited', 'published', 'released'])
    const releases = timelineView('?by=released&family=Incretins').visible
    expect(releases.slice(-3).map(r => r.pdb)).toEqual(['8YW5', '8YW3', '8YW4'])
  })

  it('round trips each filter and keeps the selected model first in the viewer', () => {
    for (const record of records) {
      for (const by of stages) {
        const filters = { by, family: record.family, receptor: record.receptor }
        const url = new URL(timelineHref(filters, record.pdb), 'https://americanpeptide.com')
        const view = timelineView(url.search)
        expect(url.pathname).toBe(timelinePath)
        expect(view.selected.pdb).toBe(record.pdb)
        expect(view.filters).toEqual(filters)
        expect(view.visible.every(r => r.family === filters.family && r.receptor === filters.receptor)).toBe(true)
        const dates = view.visible.map(r => r[by])
        expect(dates).toEqual([...dates].sort())
      }
      const url = new URL(comparisonFor(record)!.href, 'https://americanpeptide.com')
      expect(entries[selectedPair(url.search)[0]].pdb).toBe(record.pdb)
    }
  })

  it('discards unsupported values and selections outside the current family', () => {
    const filtered = timelineView('?family=Somatostatin&by=bad&receptor=GHR&pdb=3HHR')
    expect(filtered.filters).toEqual({ family: 'Somatostatin', receptor: '', by: 'published' })
    expect(filtered.receptors).toEqual(['SSTR2', 'SSTR4'])
    expect(filtered.selected.pdb).toBe('7XMR')
    expect(timelineView('?pdb=7xms').selected.pdb).toBe('7XMS')
    expect(timelineView('?pdb=bad&family=bad').visible).toHaveLength(12)
  })
})
