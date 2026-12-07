import type { CatalogCard } from './catalog-card'

// Fetches the command palette's search index once per page load. Never
// throws: null means the index is unavailable and the palette shows pages and
// categories only.
let pending: Promise<CatalogCard[] | null> | null = null

export function loadSearchIndex(): Promise<CatalogCard[] | null> {
  pending ??= (async () => {
    try {
      const res = await fetch('/api/search-index')
      if (!res.ok) return null
      const cards: unknown = await res.json()
      return Array.isArray(cards) ? (cards as CatalogCard[]) : null
    } catch {
      return null
    }
  })()
  // A failed load can be retried on the next open.
  void pending.then((cards) => {
    if (!cards) pending = null
  })
  return pending
}
