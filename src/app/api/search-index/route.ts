import { PEPTIDES } from '@/lib/peptides'
import { toCatalogCard } from '@/lib/catalog-card'

// The site-search index for the command palette: slim catalog cards, built
// once at deploy. The palette fetches it when opened (prefetched on hover or
// focus of the search button) instead of bundling the full catalog in its JS.
export const dynamic = 'force-static'

export function GET() {
  return Response.json(PEPTIDES.map(toCatalogCard), {
    headers: { 'cache-control': 'public, max-age=300, stale-while-revalidate=86400' },
  })
}
