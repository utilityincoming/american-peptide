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

export function catalogEntryHref(slug: string, search: string) {
  const params = new URLSearchParams({ from: 'catalog' })
  const filters = catalogFilters(search).toString()
  if (filters) params.set('filters', filters)
  return `/catalog/${slug}?${params}`
}

export function catalogReturnHref(slug: string, search: string) {
  const params = new URLSearchParams(search)
  if (params.get('from') !== 'catalog') return '/catalog'
  const filters = catalogFilters(params.get('filters') ?? '').toString()
  return '/catalog' + (filters ? '?' + filters : '') + '#result-' + slug
}
