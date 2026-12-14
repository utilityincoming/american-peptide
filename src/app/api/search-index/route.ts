import { receptorTargets } from '@/lib/comparison-insights'
import { homeAtlas } from '@/lib/home-atlas'
import { getAreasForPeptide } from '@/lib/research-areas'
import { PEPTIDES } from '@/lib/peptides'
import { toCatalogCard } from '@/lib/catalog-card'

// The site-search index for the command palette: slim catalog cards, built
// once at deploy. The palette fetches it when opened (prefetched on hover or
// focus of the search button) instead of bundling the full catalog in its JS.
export const dynamic = 'force-static'

export function GET() {
  const cards = PEPTIDES.map(p => {
    const atlas = homeAtlas.find(entry => entry.slug === p.slug)
    const topics = [
      ...getAreasForPeptide(p).map(area => area.label),
      ...receptorTargets(p.slug),
      atlas?.mechanism,
    ].filter(Boolean).join(' · ')
    return { ...toCatalogCard(p), topics }
  })
  return Response.json(cards, {
    headers: { 'cache-control': 'public, max-age=300, stale-while-revalidate=86400' },
  })
}
