import { entries, pairHref, type Entry } from './models'

// Keep the selected deposit on the left. Prefer another structure of
// this ligand, then a different ligand bound to the same receptor.
export function comparisonFor(entry: Entry) {
  const other = entries.find(e => e.pdb !== entry.pdb && e.slug === entry.slug)
    ?? entries.find(e => e.pdb !== entry.pdb && e.receptor === entry.receptor)
  return other && { other, href: pairHref([entry.pdb, other.pdb]) }
}

// Only structured citations can trigger a handoff. A single paper can
// cover several complexes. Offer each as a starting point once, without
// duplicating the same comparison in reverse.
export function citedComparisons(source: { url: string; pmid?: string }) {
  const direct = /^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/([1-9]\d{0,8})\/?$/.exec(source.url)
  const summary = source.url.startsWith('/catalog/') || source.url.startsWith('/research/citations?')
  const pmid = summary ? source.pmid : direct?.[1]
  const covered = new Set<string>()
  return entries.flatMap(entry => {
    if (entry.pmid !== pmid || covered.has(entry.pdb)) return []
    const pair = comparisonFor(entry)
    if (!pair) return []
    const ids = [entry.pdb]
    if (pair.other.pmid === pmid && !covered.has(pair.other.pdb)) {
      ids.push(pair.other.pdb)
      covered.add(pair.other.pdb)
    }
    covered.add(entry.pdb)
    return [{ href: pair.href, ids }]
  })
}
