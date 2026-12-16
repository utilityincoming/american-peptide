// Saved Workspace shares its existing localStorage keys with catalog stars and Design Lab.
export const WATCH_LIMIT = 100
export const WS_KEY = 'amp-workspace-v1'
export const DESIGN_KEY = 'amp-design-lab-saved'
export const WORKSPACE_CHANGE = 'amp-workspace-change'

export interface SavedDesign {
  seq: string
  ts: number
}

export interface WorkspaceState {
  watchlist: string[]
  seen: Record<string, string[]>
}

export function parseWatchlist(raw: string | null): WorkspaceState {
  if (raw === null) return { watchlist: [], seen: {} }
  const { watchlist, seen } = JSON.parse(raw)
  const validSlug = (s: unknown) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(s)
  if (!Array.isArray(watchlist) || watchlist.length > WATCH_LIMIT || !watchlist.every(validSlug) ||
      new Set(watchlist).size !== watchlist.length || !seen || typeof seen !== 'object' || Array.isArray(seen)) {
    throw new Error('Invalid watchlist')
  }
  for (const [slug, ids] of Object.entries(seen)) {
    if (!validSlug(slug) || !Array.isArray(ids) || ids.length > 200 ||
        !ids.every(id => typeof id === 'string' && /^(?:NCT\d{8}|\d{1,10})$/.test(id))) {
      throw new Error('Invalid read history')
    }
  }
  return { watchlist, seen }
}

function read() {
  return parseWatchlist(localStorage.getItem(WS_KEY))
}

function write(state: WorkspaceState) {
  localStorage.setItem(WS_KEY, JSON.stringify(state))
  window.dispatchEvent(new Event(WORKSPACE_CHANGE))
}

export function isWatched(slug: string): boolean {
  try {
    return read().watchlist.includes(slug)
  } catch {
    return false
  }
}

export function toggleWatch(slug: string): boolean {
  const state = read()
  if (state.watchlist.includes(slug)) {
    removeWatch(slug)
    return false
  }
  if (state.watchlist.length >= WATCH_LIMIT) throw new Error('Watchlist full')
  state.watchlist.unshift(slug)
  write(state)
  return true
}

export function removeWatch(slug: string) {
  const state = read()
  state.watchlist = state.watchlist.filter(s => s !== slug)
  delete state.seen[slug]
  write(state)
}

export function markSeen(slug: string, ids: string[]) {
  const state = read()
  if (!state.watchlist.includes(slug)) return
  const merged = new Set([...(state.seen[slug] ?? []), ...ids])
  state.seen[slug] = [...merged].slice(-200)
  write(state)
}
