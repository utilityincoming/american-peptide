// These searches also match other sequences (AEDG), protein salt bridges
// (Lys-Glu) and an unrelated ViLoN algorithm. Check abstracts before adding IDs.
const reviewed = new Map<string, string[]>([
  ['cartalax', ['37782646', '37356100']],
  ['vilon', [
    '16705247', '11713572', '37042594', '11276315', '10944717', '25826983',
    '22803057', '12420071', '11687853', '16308980', '11140587',
  ]],
])

export function reviewedPmids(slug: string) {
  return reviewed.get(slug)
}

export function matchesCompound(slug: string, pmid: string) {
  // The GHK preprint names the free peptide in its title but tested GHK-Cu.
  if (slug === 'ghk' && pmid === '38014118') return false
  return reviewedPmids(slug)?.includes(pmid) ?? true
}

// Describe the specific publication, independently of the compound's evidence floor.
export function publicationLabel(article: { pmid: string; journal: string | null }) {
  if (/^(bioRxiv|medRxiv|Research Square|arXiv|ChemRxiv|Preprints\.org)\b/i.test(article.journal ?? '')) {
    return 'Preprint · Not peer reviewed'
  }
  if (article.pmid === '38024708') return 'Computational study · Molecular dynamics simulation'
  return null
}
