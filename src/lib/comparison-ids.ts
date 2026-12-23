export const MAX_COMPARE = 4

export function pairKey(a: string, b: string) {
  return [a, b].sort().join(',')
}

export function parseComparisonIds(raw: string | string[] | undefined, known?: ReadonlySet<string>): string[] {
  if (Array.isArray(raw)) raw = raw.join(',')
  if (!raw) return []
  const ids = new Set<string>()
  for (const token of raw.split(',')) {
    const slug = token.trim()
    if (/^[a-z0-9][a-z0-9-]*$/.test(slug) && (!known || known.has(slug))) ids.add(slug)
    if (ids.size === MAX_COMPARE) break
  }
  return [...ids]
}

export function comparisonHref(selection: string[]): string {
  const ids = parseComparisonIds(selection)
  return ids.length ? '/catalog/compare?ids=' + ids.join(',') : '/catalog/compare'
}
