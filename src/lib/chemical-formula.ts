/** Mark element/group counts as subscripts, preserving leading coefficients and explicit charge notation. */
export function formulaParts(formula: string): { text: string; subscript: boolean }[] {
  const parts: { text: string; subscript: boolean }[] = []
  let offset = 0
  for (const match of formula.matchAll(/(?:[A-Z][a-z]?|[)\]])(\d+)/g)) {
    const count = match[1]
    const start = match.index + match[0].length - count.length
    parts.push({ text: formula.slice(offset, start), subscript: false }, { text: count, subscript: true })
    offset = start + count.length
  }
  if (offset < formula.length) parts.push({ text: formula.slice(offset), subscript: false })
  return parts
}
