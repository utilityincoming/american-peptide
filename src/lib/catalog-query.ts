export function normalizeCatalogQuery(value: string | null | undefined): string | null {
  return value?.trim().toLowerCase() || null
}

/** Lowercase letters and digits only: "BPC-157", "bpc 157" and "bpc157" agree. */
export function compactCatalogText(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '')
}

// Records are immutable for the lifetime of a catalog build. Cache by record
// identity so repeated queries never rebuild the same searchable text.
type SearchRecord = {
  name: string
  aliases?: string[]
  shortDescription: string
  /** Only read when the matcher is created with includeFullDescription. */
  description?: string
}

type SearchText = { text: string; names: string[] }

function namesOf(record: { name: string; aliases?: string[]; slug?: string }): string[] {
  return [record.name, ...(record.aliases ?? []), ...(record.slug ? [record.slug] : [])]
    .map(compactCatalogText)
    .filter(Boolean)
}

/**
 * Substring search over name, aliases and descriptions. Names and aliases also
 * match with spacing and punctuation ignored, so "bpc 157" finds BPC-157 and
 * "pt141" finds PT-141. Descriptions keep plain substring matching, because
 * joining every word of a paragraph would match across word boundaries.
 */
export function createCatalogMatcher(includeFullDescription: boolean) {
  const index = new WeakMap<SearchRecord, SearchText>()
  return (record: SearchRecord, query: string) => {
    let entry = index.get(record)
    if (entry === undefined) {
      entry = {
        text: [
          record.name,
          record.shortDescription,
          ...(includeFullDescription ? [record.description] : []),
          ...(record.aliases ?? []),
        ].join(' ').toLowerCase(),
        names: namesOf(record),
      }
      index.set(record, entry)
    }
    if (entry.text.includes(query)) return true
    const compact = compactCatalogText(query)
    return compact.length >= 3 && entry.names.some(name => name.includes(compact))
  }
}

/** Edit distance with transpositions, abandoned once it exceeds `max`. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prevPrev: number[] = []
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prevPrev[j - 2] + 1)
      }
      row.push(value)
      best = Math.min(best, value)
    }
    if (best > max) return max + 1
    prevPrev = prev
    prev = row
  }
  return prev[b.length]
}

type SuggestRecord = { slug: string; name: string; aliases?: string[] }

/**
 * Catalog entries closest to a query that matched nothing: misspellings
 * ("smaglutide"), or a brand name one letter off an alias. Short queries need
 * an exact name, so three letters never suggest unrelated compounds.
 */
export function suggestCatalogMatches<T extends SuggestRecord>(records: readonly T[], query: string, limit = 3): T[] {
  const compact = compactCatalogText(query)
  if (compact.length < 3 || compact.length > 60) return []
  const max = compact.length < 5 ? 0 : compact.length < 9 ? 1 : 2
  const scored: { record: T; score: number }[] = []
  for (const record of records) {
    let score = Infinity
    for (const name of namesOf(record)) {
      // A query that starts a longer name ("semagl") ranks just after an exact one.
      score = Math.min(score, name.startsWith(compact) ? 0.5 : editDistance(compact, name, max))
    }
    if (score <= Math.max(max, 0.5)) scored.push({ record, score })
  }
  return scored
    .sort((a, b) => a.score - b.score || a.record.name.localeCompare(b.record.name, 'en'))
    .slice(0, limit)
    .map(s => s.record)
}
