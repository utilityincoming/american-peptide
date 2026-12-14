import { floorFilters } from './catalog-discovery'
import { collections } from './map-guides'
import { parseComparisonIds } from './comparison-ids'
import { mapSlugs } from './map-comparison'
import type { Molecule } from './map-summary'

export const galleryPath = '/research-atlas/gallery'
export const masses = [['small', 'Under 1 kDa'], ['medium', '1 to <3 kDa'], ['large', '3 kDa or more']]
export const orders = [['name', 'Name A–Z'], ['light', 'Lightest first'], ['heavy', 'Heaviest first']]
const featured = ['semaglutide', 'ghk-cu', 'glutathione', 'tirzepatide', 'ss-31', 'bpc-157']

export function galleryView(search: string) {
  const params = new URLSearchParams(search)
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    collection: collections.find(group => group.key === params.get('collection'))?.key ?? '',
    floor: floorFilters.find(([id]) => id === params.get('floor'))?.[0] ?? '',
    mass: masses.find(([id]) => id === params.get('mass'))?.[0] ?? '',
    sort: orders.find(([id]) => id === params.get('sort'))?.[0] ?? '',
    ids: parseComparisonIds(params.get('ids') ?? undefined, mapSlugs).slice(0, 2),
  }
}

type View = ReturnType<typeof galleryView>

export function galleryHref({ q, collection, floor, mass, sort, ids }: View) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (collection) params.set('collection', collection)
  if (floor) params.set('floor', floor)
  if (mass) params.set('mass', mass)
  if (sort) params.set('sort', sort)
  if (ids.length) params.set('ids', ids.join(','))
  return galleryPath + (params.size ? '?' + params : '')
}

export function galleryMatches(entries: Molecule[], { q, collection, floor, mass, sort }: View) {
  const group = collections.find(group => group.key === collection)
  const term = q.trim().toLowerCase()
  const rank = (slug: string) => featured.includes(slug) ? featured.indexOf(slug) : featured.length
  return entries.filter(m => {
    if (floor && m.floor !== floor) return false
    if (group && !group.members.includes(m.slug)) return false
    const band = m.mass < 1000 ? 'small' : m.mass < 3000 ? 'medium' : 'large'
    return (!mass || band === mass) && [m.name, m.slug, m.formula, String(m.cid)].some(s => s.toLowerCase().includes(term))
  }).sort((a, b) => {
    if (sort === 'light') return a.mass - b.mass
    if (sort === 'heavy') return b.mass - a.mass
    return sort === 'name' ? 0 : rank(a.slug) - rank(b.slug)
  })
}
