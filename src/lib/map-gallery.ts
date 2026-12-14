import { floorFilters, masses, matchesMass } from './catalog-discovery'
import { collections } from './map-guides'
import { parseComparisonIds } from './comparison-ids'
import { mapSlugs } from './map-comparison'
import type { Molecule } from './map-summary'

export const galleryPath = '/research-atlas/gallery'
export const orders = [['name', 'Name A–Z'], ['light', 'Lightest first'], ['heavy', 'Heaviest first']]
const featured = ['semaglutide', 'ghk-cu', 'glutathione', 'tirzepatide', 'ss-31', 'bpc-157']

export function galleryView(search: string, areas: { slug: string }[] = []) {
  const params = new URLSearchParams(search)
  return {
    area: areas.find(area => area.slug === params.get('area'))?.slug ?? '',
    q: (params.get('q') ?? '').slice(0, 100),
    collection: collections.find(group => group.key === params.get('collection'))?.key ?? '',
    floor: floorFilters.find(([id]) => id === params.get('floor'))?.[0] ?? '',
    mass: masses.find(([id]) => id === params.get('mass'))?.[0] ?? '',
    sort: orders.find(([id]) => id === params.get('sort'))?.[0] ?? '',
    ids: parseComparisonIds(params.get('ids') ?? undefined, mapSlugs).slice(0, 2),
  }
}

type View = ReturnType<typeof galleryView>

export function galleryHref({ q, collection, area, floor, mass, sort, ids }: View) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (collection) params.set('collection', collection)
  if (area) params.set('area', area)
  if (floor) params.set('floor', floor)
  if (mass) params.set('mass', mass)
  if (sort) params.set('sort', sort)
  if (ids.length) params.set('ids', ids.join(','))
  return galleryPath + (params.size ? '?' + params : '')
}

export function galleryMatches(entries: (Molecule & { areas?: string[] })[], { q, collection, area, floor, mass, sort }: View) {
  const group = collections.find(group => group.key === collection)
  const term = q.trim().toLowerCase()
  const rank = (slug: string) => featured.includes(slug) ? featured.indexOf(slug) : featured.length
  return entries.filter(m => {
    if (floor && m.floor !== floor) return false
    if (group && !group.members.includes(m.slug)) return false
    if (area && !m.areas?.includes(area)) return false
    return matchesMass(m.mass, mass) && [m.name, m.slug, m.formula, String(m.cid)].some(s => s.toLowerCase().includes(term))
  }).sort((a, b) => {
    if (sort === 'light') return a.mass - b.mass
    if (sort === 'heavy') return b.mass - a.mass
    return sort === 'name' ? 0 : rank(a.slug) - rank(b.slug)
  })
}
