const filterKeys = ['q', 'category', 'synthesis', 'difficulty', 'minDa', 'maxDa', 'fda', 'sequence', 'exact', 'evidence', 'phase', 'floor', 'area', 'mechanism', 'mass', 'study'] as const

function catalogFilters(search: string) {
  const source = new URLSearchParams(search)
  const filters = new URLSearchParams()
  for (const key of filterKeys) {
    const value = source.get(key)
    if (value) filters.set(key, value)
  }
  return filters
}

export function catalogEntryHref(slug: string) {
  return '/catalog/' + slug
}

export function catalogOrigin(search: string) {
  const filters = catalogFilters(search).toString()
  return '/catalog' + (filters ? '?' + filters : '')
}

export function catalogReturnHref(slug: string, search: string, origin?: string) {
  const params = new URLSearchParams(search)
  // Continue accepting previously shared ?from=catalog&filters=… URLs.
  const legacy = params.get('from') === 'catalog'
  if (!legacy && origin !== '/catalog' && !origin?.startsWith('/catalog?')) return '/catalog'
  const query = legacy ? params.get('filters') : origin?.split('?')[1]
  return catalogOrigin(query ?? '') + '#result-' + slug
}
