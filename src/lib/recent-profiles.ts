// Store only public slugs, scoped to this tab. Resolve them against current catalog data.
const key = 'ap:recent-profiles'

export function recentSlugs(): string[] {
  try {
    const data: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    return Array.isArray(data) ? data.filter(item => typeof item === 'string').slice(0, 5) : []
  } catch {
    return []
  }
}

export function rememberProfile(slug: string) {
  try {
    const next = [slug, ...recentSlugs().filter(id => id !== slug)].slice(0, 5)
    sessionStorage.setItem(key, JSON.stringify(next))
  } catch { /* Browsing still works when storage is blocked. */ }
}

export function clearRecent() {
  try { sessionStorage.removeItem(key) } catch { /* Storage is optional. */ }
}
