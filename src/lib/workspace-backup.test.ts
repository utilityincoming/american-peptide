import { afterEach, expect, it, vi } from 'vitest'
import { libraryJson, LIBRARY_KEY, type LibraryEntry } from './research-library'
import { backupJson, previewRestore, readWorkspace, restoreWorkspace, workspaceSnapshot, type Workspace } from './workspace-backup'
import { DESIGN_KEY, WS_KEY, toggleWatch } from './workspace'

const note: LibraryEntry = { kind: 'note', title: 'Follow-up', note: 'Check references', value: '' }
const empty: Workspace = { watchlist: [], seen: {}, entries: [], designs: [] }
const full: Workspace = {
  watchlist: ['semaglutide'],
  seen: { semaglutide: ['33567185'] },
  entries: [note],
  designs: [{ seq: 'GHK', ts: 100 }],
}

afterEach(() => vi.unstubAllGlobals())

it('round-trips all stores and merges legacy backups without dropping existing records', () => {
  expect(previewRestore(empty, backupJson(full))).toEqual(full)
  expect(previewRestore(full, backupJson(full))).toEqual(full)
  const revision = { ...note, note: 'Updated' }
  expect(previewRestore({ ...full, entries: [note, note] }, libraryJson([note, revision])))
    .toEqual({ ...full, entries: [note, note, revision] })
})

it('merges read history and keeps the original timestamp for duplicate designs', () => {
  const incoming = { ...full, seen: { semaglutide: ['33567185', 'NCT05822830'] }, designs: [{ seq: 'GHK', ts: 200 }] }
  expect(previewRestore(full, backupJson(incoming))).toEqual({ ...full, seen: incoming.seen })
})

it('rejects invalid paths, malformed fields and over-limit merges before any writes', () => {
  for (const patch of [
    { watchlist: ['../catalog'] }, { seen: { test: 'oops' } }, { designs: [{ seq: '/?', ts: 1 }] },
    { entries: [{ ...note, kind: 'article', value: 'javascript:alert(1)' }] },
    { watchlist: Array.from({ length: 100 }, (_, i) => 'item-' + i) },
    { designs: Array.from({ length: 12 }, (_, i) => ({ seq: 'G'.repeat(i + 1), ts: i })) },
  ]) expect(() => previewRestore(full, JSON.stringify({ ...empty, version: 2, ...patch }))).toThrow()
  expect(() => previewRestore(empty, ' '.repeat(4000001))).toThrow()
})

function storage() {
  const map = new Map([[LIBRARY_KEY, libraryJson([note])]])
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => map.set(key, value),
    removeItem: (key: string) => map.delete(key),
  })
  return map
}

it('restores a confirmed merge and rejects a stale preview', () => {
  storage()
  const snapshot = workspaceSnapshot()!
  restoreWorkspace(snapshot, full)
  expect(readWorkspace(workspaceSnapshot()!)).toEqual(full)
  expect(() => restoreWorkspace(snapshot, empty)).toThrow('changed')
  expect(readWorkspace(workspaceSnapshot()!)).toEqual(full)
})

it('rolls back prior writes when the final store refuses the import', () => {
  storage()
  const original = workspaceSnapshot()!
  const setItem = localStorage.setItem
  vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
    if (key === DESIGN_KEY) throw new Error('Quota')
    setItem(key, value)
  })
  expect(() => restoreWorkspace(original, { ...full, entries: [note, note] })).toThrow('Quota')
  expect(workspaceSnapshot()).toBe(original)
})

it('refuses to overwrite corrupt or full watchlists', () => {
  const map = storage()
  for (const raw of ['{', JSON.stringify({ watchlist: Array.from({ length: 100 }, (_, i) => 'p-' + i), seen: {} })]) {
    map.set(WS_KEY, raw)
    expect(() => toggleWatch('semaglutide')).toThrow()
    expect(map.get(WS_KEY)).toBe(raw)
  }
})
