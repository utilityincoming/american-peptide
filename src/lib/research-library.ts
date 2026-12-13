import { comparisonHref, parseComparisonIds } from './comparison-ids'

export interface LibraryEntry {
  kind: 'comparison' | 'article' | 'trial' | 'report' | 'note'
  title: string
  value: string
  note: string
}

const KEY = 'amp-research-library-v1'
const EVENT = 'amp-library-change'

export function entryHref({ kind, value }: LibraryEntry) {
  if (kind === 'article' && /^\d{1,10}$/.test(value)) return 'https://pubmed.ncbi.nlm.nih.gov/' + value + '/'
  if (kind === 'trial' && /^NCT\d{8}$/.test(value)) return 'https://clinicaltrials.gov/study/' + value
  if (kind === 'comparison') {
    const ids = parseComparisonIds(value)
    if (ids.length >= 2 && ids.join(',') === value) return comparisonHref(ids)
  }
}

export function parseLibrary(raw: string): LibraryEntry[] {
  const data = JSON.parse(raw)
  if (data?.version !== 1 || !Array.isArray(data.entries) || data.entries.length > 500) {
    throw new Error('Invalid library')
  }
  return data.entries.map((entry: LibraryEntry) => {
    const { kind, title, value, note } = entry
    if (typeof title !== 'string' || !title.trim() || title.length > 2000 ||
        typeof value !== 'string' || value.length > 50000 ||
        typeof note !== 'string' || note.length > 10000 ||
        (kind !== 'note' && kind !== 'report' && !entryHref(entry))) {
      throw new Error('Invalid entry')
    }
    return { kind, title, value, note }
  })
}

export function mergeLibrary(current: LibraryEntry[], incoming: LibraryEntry[]) {
  const unique = new Map([...current, ...incoming].map((item) => [JSON.stringify([item.kind, item.title, item.value, item.note]), item]))
  return [...unique.values()]
}

export function libraryJson(entries: LibraryEntry[]) {
  return JSON.stringify({ version: 1, entries })
}

export function snapshot() {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function subscribe(refresh: () => void) {
  window.addEventListener(EVENT, refresh)
  window.addEventListener('storage', refresh)
  return () => {
    window.removeEventListener(EVENT, refresh)
    window.removeEventListener('storage', refresh)
  }
}

export function updateLibrary(change: (entries: LibraryEntry[]) => LibraryEntry[]) {
  const raw = localStorage.getItem(KEY)
  const next = libraryJson(change(raw === null ? [] : parseLibrary(raw)))
  if (new Blob([next]).size > 2000000) throw new Error('Library full')
  parseLibrary(next)
  localStorage.setItem(KEY, next)
  window.dispatchEvent(new Event(EVENT))
}
