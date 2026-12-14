import { expandedMaps } from './atlas-expansion'
import { atlasPath, atlasSlugs, hasAtlasFigures } from './atlas-figures'
import { parseComparisonIds } from './comparison-ids'

export const mapSlugs = new Set<string>([...atlasSlugs, ...expandedMaps])
export const mapPath = '/research-atlas/compare'

export function mapPair(raw: string | null) {
  const ids = parseComparisonIds(raw ?? undefined, mapSlugs)
  const first = ids[0] ?? 'semaglutide'
  const second = ids[1] ?? (first === 'semaglutide' ? 'liraglutide' : 'semaglutide')
  return [first, second]
}

export function mapHref(ids: string[]) {
  return mapPath + '?ids=' + mapPair(ids.join(',')).join(',')
}

export function mapBase(slug: string) {
  return (hasAtlasFigures(slug) ? atlasPath(slug) : '/graphics/atlas') + '/' + slug
}
