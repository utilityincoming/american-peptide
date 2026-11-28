export const MAX_COMPARE = 4

export function parseComparisonIds(raw: string | string[] | undefined): string[] {
  if (Array.isArray(raw)) raw = raw.join(',')
  if (!raw) return []
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_COMPARE)
}
