import type { CatalogCard } from './catalog-card'

export type SearchCard = CatalogCard & { topics?: string }

// Fetches the command palette's search index once per page load. Never
// throws: null means the index is unavailable and the palette shows pages and
// categories only.
let pending: Promise<SearchCard[] | null> | null = null

export function loadSearchIndex(): Promise<SearchCard[] | null> {
  pending ??= (async () => {
    try {
      const res = await fetch('/api/search-index')
      if (!res.ok) return null
      const cards: unknown = await res.json()
      return Array.isArray(cards) ? (cards as SearchCard[]) : null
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
