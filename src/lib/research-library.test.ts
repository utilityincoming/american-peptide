import { expect, it } from 'vitest'
import { entryHref, libraryJson, mergeLibrary, parseLibrary, type LibraryEntry } from './research-library'

const entries: LibraryEntry[] = [
  { kind: 'note', title: 'Sources', note: 'Review', value: '' },
  { kind: 'report', title: 'COA', value: 'Checklist', note: 'Verify lot' },
  { kind: 'article', title: 'Paper', value: '123', note: '' },
  { kind: 'trial', title: 'Study', value: 'NCT12345678', note: '' },
  { kind: 'comparison', title: 'Pair', value: 'bpc-157,ghk-cu', note: '' },
]

it('round-trips notes and reports and keeps distinct revisions on merge', () => {
  const copy = parseLibrary(libraryJson(entries))
  expect(copy).toEqual(entries)
  expect(mergeLibrary(entries, copy)).toEqual(entries)
  expect(mergeLibrary(entries, [{ ...copy[0], note: 'Revised' }])).toHaveLength(6)
  expect(copy.map(entryHref)).toEqual([
    undefined, undefined, 'https://pubmed.ncbi.nlm.nih.gov/123/',
    'https://clinicaltrials.gov/study/NCT12345678', '/catalog/compare?ids=bpc-157,ghk-cu',
  ])
})

it('rejects invalid versions, oversized collections and unsafe link values', () => {
  expect(() => parseLibrary('{}')).toThrow()
  expect(() => parseLibrary(libraryJson(Array(501).fill(entries[0])))).toThrow()
  for (const item of entries.slice(2)) {
    expect(() => parseLibrary(libraryJson([{ ...item, value: 'javascript:alert(1)' }]))).toThrow()
  }
})
