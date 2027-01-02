// What "American peptides" means on this site.
//
// The public page is an essay in American Peptide's own voice. It does not
// list, link, or brief other businesses. Catalog search still recognizes the
// plural phrase so a name lookup does not dead-end as a missing compound.

export const NAME_GUIDE_PATH = '/american-peptides'
export const NAME_GUIDE_UPDATED = '2027-01-01'

export const NAME_GUIDE_TITLE = 'What American peptides means'
export const NAME_GUIDE_DESCRIPTION =
  'American Peptide’s reading of the phrase: a U.S. research reference, a class of compounds, and the difference between a study, a label, and a seller.'

export const NAME_GUIDE_FAQS = [
  {
    q: 'What is American Peptide?',
    a: 'American Peptide is the company behind AmericanPeptide.com. We publish a research catalog, cited evidence notes, and tools for reading peptide chemistry. We do not sell peptides or take orders.',
  },
  {
    q: 'Does American peptides mean peptides made in the United States?',
    a: 'Not by itself. Shipping from the United States does not show where a peptide was made. A U.S. approval, a published study, and a seller’s origin claim are three different facts.',
  },
  {
    q: 'Are research peptides the same as approved peptide medicines?',
    a: 'No. Some catalog entries are approved medicines with labels. Many others are research compounds. A paper, a trial registration, and an approval answer different questions.',
  },
  {
    q: 'I placed an order and landed here. What should I do?',
    a: 'Use the seller named on your receipt. American Peptide does not hold orders, accounts, or shipping details for a purchase made somewhere else.',
  },
] as const

const NAME_GUIDE_QUERY =
  /^(american peptides?|americanpeptides?(?: us| com)?|american peptide company|apc peptides?)$/

/** True when a catalog search is a name or category phrase, not a compound lookup. */
export function matchesNameGuideQuery(query: string): boolean {
  const normalized = query.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  return NAME_GUIDE_QUERY.test(normalized)
}
