import { LIBRARY_KEY, libraryJson, mergeLibrary, parseLibrary, subscribe, type LibraryEntry } from './research-library'
import { DESIGN_KEY, WATCH_LIMIT, WS_KEY, WORKSPACE_CHANGE, parseWatchlist, type SavedDesign, type WorkspaceState } from './workspace'

export interface Workspace extends WorkspaceState {
  entries: LibraryEntry[]
  designs: SavedDesign[]
}

const keys = [LIBRARY_KEY, WS_KEY, DESIGN_KEY]
export const MAX_BACKUP_BYTES = 4000000

export function workspaceSnapshot() {
  try {
    return JSON.stringify(keys.map(key => localStorage.getItem(key)))
  } catch {
    return null
  }
}

export function subscribeWorkspace(refresh: () => void) {
  const unsubscribe = subscribe(refresh)
  window.addEventListener(WORKSPACE_CHANGE, refresh)
  return () => {
    unsubscribe()
    window.removeEventListener(WORKSPACE_CHANGE, refresh)
  }
}

function parseDesigns(data: unknown): SavedDesign[] {
  if (!Array.isArray(data) || data.length > 12) throw new Error('Invalid designs')
  return data.map(({ seq, ts }) => {
    if (typeof seq !== 'string' || !/^[ACDEFGHIKLMNPQRSTVWY]+$/.test(seq) ||
        !Number.isSafeInteger(ts) || ts < 0) throw new Error('Invalid design')
    return { seq, ts }
  })
}

export function readWorkspace(snapshot: string): Workspace {
  const [library, watch, designs] = JSON.parse(snapshot)
  return {
    entries: library === null ? [] : parseLibrary(library),
    ...parseWatchlist(watch),
    designs: designs === null ? [] : parseDesigns(JSON.parse(designs)),
  }
}

export function backupJson(data: Workspace) {
  const json = JSON.stringify({ version: 2, ...data })
  if (new Blob([json]).size > MAX_BACKUP_BYTES) throw new Error('Backup too large')
  return json
}

// Add new records only. Keep existing ordering, timestamps and distinct note revisions.
export function previewRestore(current: Workspace, raw: string): Workspace {
  if (new Blob([raw]).size > MAX_BACKUP_BYTES) throw new Error('Backup too large')
  const file = JSON.parse(raw)
  const legacy = file.version === 1
  if (!legacy && file.version !== 2) throw new Error('Invalid version')
  const incoming = legacy ? parseLibrary(raw) : parseLibrary(libraryJson(file.entries))
  const entries = mergeLibrary(current.entries, incoming)
  const library = libraryJson(entries)
  if (new Blob([library]).size > 2000000) throw new Error('Library full')
  parseLibrary(library)

  const watchlist = [...current.watchlist]
  const seen = { ...current.seen }
  const designs = [...current.designs]
  if (!legacy) {
    const watch = parseWatchlist(raw)
    for (const slug of watch.watchlist) {
      if (!watchlist.includes(slug)) watchlist.push(slug)
    }
    for (const [slug, ids] of Object.entries(watch.seen)) {
      const existing = Object.hasOwn(seen, slug) ? seen[slug] : []
      seen[slug] = [...new Set([...existing, ...ids])]
      if (seen[slug].length > 200) throw new Error('Read history full')
    }
    for (const design of parseDesigns(file.designs)) {
      if (!designs.some(d => d.seq === design.seq)) designs.push(design)
    }
  }
  if (watchlist.length > WATCH_LIMIT || designs.length > 12) throw new Error('Workspace full')
  const result = { entries, watchlist, seen, designs }
  backupJson(result)
  return result
}

// localStorage has no multi-key transaction. Compare the preview with current
// storage before writing, and undo only our own writes on quota errors.
export function restoreWorkspace(snapshot: string, data: Workspace) {
  if (workspaceSnapshot() !== snapshot) throw new Error('Workspace changed')
  const previous = JSON.parse(snapshot)
  const values = [
    libraryJson(data.entries),
    JSON.stringify({ watchlist: data.watchlist, seen: data.seen }),
    JSON.stringify(data.designs),
  ]
  const written: number[] = []
  try {
    keys.forEach((key, index) => {
      if (previous[index] === values[index]) return
      localStorage.setItem(key, values[index])
      written.push(index)
    })
  } catch (error) {
    for (const index of written.reverse()) {
      const key = keys[index]
      if (localStorage.getItem(key) !== values[index]) continue
      if (previous[index] === null) localStorage.removeItem(key)
      else localStorage.setItem(key, previous[index])
    }
    throw error
  } finally {
    window.dispatchEvent(new Event(WORKSPACE_CHANGE))
  }
}
