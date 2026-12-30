import { entries, pairHref, type Entry } from './models'

// Keep the selected deposit on the left. Prefer another structure of
// this ligand, then a different ligand bound to the same receptor.
export function comparisonFor(entry: Entry) {
  const other = entries.find(e => e.pdb !== entry.pdb && e.slug === entry.slug)
    ?? entries.find(e => e.pdb !== entry.pdb && e.receptor === entry.receptor)
  return other && { other, href: pairHref([entry.pdb, other.pdb]) }
}

type Source = { url: string; pmid?: string; preferredPdbs?: string[] }

// A study summary must be for this ligand and this paper. Plain catalog
// links, search parameters on PubMed and free text cannot identify a study.
export function citedStructures(source: Source) {
  const direct = /^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/([1-9]\d{0,8})\/?$/.exec(source.url)
  if (direct) {
    if (source.pmid !== undefined && source.pmid !== direct[1]) return []
    return entries.filter(e => e.pmid === direct[1])
  }
  return entries.filter(e => e.pmid === source.pmid && (
    source.url === '/catalog/' + e.slug + '#record-review' ||
    source.url === '/research/citations?compound=' + e.slug + '#featured-paper'
  ))
}

// Keep the citation order of this answer. An editorial summary and a
// primary record can point to the same deposit.
export function answerStructures(sources: Source[]) {
  const first = new Set<Entry>()
  const rest = new Set<Entry>()
  for (const source of sources) {
    const records = citedStructures(source)
    const preferred = Array.isArray(source.preferredPdbs) ? source.preferredPdbs : []
    for (const record of records) {
      if (!preferred.length || preferred.includes(record.pdb)) first.add(record)
      else rest.add(record)
    }
  }
  return [...first, ...[...rest].filter(m => !first.has(m))]
}

export function citedComparisons(source: Source) {
  const covered = new Set<string>()
  return citedStructures(source).flatMap(entry => {
    if (covered.has(entry.pdb)) return []
    const pair = comparisonFor(entry)
    if (!pair) return []
    const ids = [entry.pdb]
    if (pair.other.pmid === entry.pmid && !covered.has(pair.other.pdb)) {
      ids.push(pair.other.pdb)
      covered.add(pair.other.pdb)
    }
    covered.add(entry.pdb)
    return [{ href: pair.href, ids, other: pair.other, related: entry.pmid !== pair.other.pmid }]
  })
}
