import { browsePath, entries, pairHref, type Entry } from '../models'
import { resolveStructures } from '../query'
import { deposits } from '../fingerprint'

export const facets = {
  family: { label: 'Family', values: [...new Set(entries.map(e => e.family))].sort() },
  method: { label: 'Method', values: [...new Set(entries.map(e => e.method))].sort() },
  resolution: { label: 'Resolution up to', values: ['2.50', '2.75', '3.00', '3.25', '3.50'] },
  year: { label: 'PDB release year', values: [...new Set(entries.map(e => e.released.slice(0, 4)))].sort().reverse() },
}
type Key = keyof typeof facets
export const keys = Object.keys(facets) as Key[]
export type Filters = Record<Key, string>
export const empty: Filters = { family: '', method: '', resolution: '', year: '' }
export type Id = Entry['pdb']

export function results(filters: Filters, query: string) {
  return resolveStructures(query, 'browse').matches.filter(e =>
    (!filters.family || e.family === filters.family) &&
    (!filters.method || e.method === filters.method) &&
    (!filters.year || e.released.startsWith(filters.year)) &&
    (!filters.resolution || Number(e.resolution) <= Number(filters.resolution)))
}

export function toggle(ids: Id[], id: Id) {
  if (ids.includes(id)) return ids.filter(value => value !== id)
  return ids.length < 2 ? [...ids, id] : ids
}

// Keep free text local. Only recognized facets and distinct atlas IDs
// are restored on reload or when returning from a comparison.
export function browseView(search: string) {
  const params = new URLSearchParams(search)
  const filters = { ...empty }
  for (const key of keys) {
    filters[key] = facets[key].values.find(value => value === params.get(key)) ?? ''
  }
  const ids: Id[] = []
  for (const token of params.get('ids')?.split(',') ?? []) {
    const match = entries.find(e => e.pdb === token.toUpperCase())
    if (match && !ids.includes(match.pdb)) ids.push(match.pdb)
    if (ids.length === 2) break
  }
  return { filters, ids }
}

export function browseHref(filters: Filters, ids: Id[]) {
  const params = new URLSearchParams()
  for (const key of keys) if (filters[key]) params.set(key, filters[key])
  if (ids.length) params.set('ids', ids.join(','))
  return browsePath + (params.size ? '?' + params : '')
}

export function fingerprintHref(entry: Entry) {
  if (!deposits.some(d => d.pdb === entry.pdb)) return
  const other = deposits.find(d => d.pdb !== entry.pdb)
  return other && pairHref([entry.pdb, other.pdb]) + '#fingerprint'
}
