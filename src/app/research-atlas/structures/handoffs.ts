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
  const records = paperStructures(source)
  const ids = source.preferredPdbs
  return ids === undefined ? records : records.filter(e => Array.isArray(ids) && ids.includes(e.pdb))
}

function paperStructures(source: Source) {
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
  return [...new Set(sources.flatMap(citedStructures))]
}

export function citedComparisons(source: Source) {
  const covered = new Set<string>()
  const records = citedStructures(source)
  return records.flatMap(entry => {
    if (covered.has(entry.pdb)) return []
    const pair = comparisonFor(entry)
    if (!pair) return []
    const ids = [entry.pdb]
    if (records.includes(pair.other) && !covered.has(pair.other.pdb)) {
      ids.push(pair.other.pdb)
      covered.add(pair.other.pdb)
    }
    covered.add(entry.pdb)
    return [{ href: pair.href, ids, other: pair.other, related: !records.includes(pair.other) }]
  })
}
