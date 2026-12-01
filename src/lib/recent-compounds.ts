const key = 'ap-recent-compounds'
const limit = 5

export function recentCompounds(): string[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(data)) return []
    return [...new Set(data.filter((s): s is string =>
      typeof s === 'string' && /^[a-z0-9-]{1,100}$/.test(s)))].slice(0, limit)
  } catch { return [] }
}

export function rememberCompound(slug: string) {
  try {
    localStorage.setItem(key, JSON.stringify([slug, ...recentCompounds().filter(s => s !== slug)].slice(0, limit)))
  } catch { /* Browser storage is optional. */ }
}

export function clearRecentCompounds() {
  try { localStorage.removeItem(key) } catch { /* Storage unavailable. */ }
}
