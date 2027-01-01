// Name guide for similarly named peptide sites.
//
// People type "american peptides" for several unrelated destinations: this
// research reference, a store that uses that plural name, a domain listing,
// and the former American Peptide Company. This module is the single source
// for the public page, catalog empty-search recovery, and tests.
//
// Facts below were checked on NAME_GUIDE_CHECKED against the live sites.
// Recheck before changing a domain, address, or "for sale" statement.

export const NAME_GUIDE_PATH = '/american-peptides'
export const NAME_GUIDE_CHECKED = '2026-12-31'

export const NAME_GUIDE_TITLE = 'American Peptides: which site is which'
export const NAME_GUIDE_DESCRIPTION =
  'AmericanPeptide.com is a research-peptide reference, not the American Peptides store. See which similarly named sites are which, and where to go next.'

export interface NameGuideSite {
  name: string
  address: string
  href?: string
  role: string
  note: string
}

export const NAME_GUIDE_SITES: NameGuideSite[] = [
  {
    name: 'American Peptide',
    address: 'americanpeptide.com',
    href: '/',
    role: 'This site. An independent research reference.',
    note: 'Catalog profiles, cited evidence, calculators and a COA decoder. It does not sell peptides or take orders.',
  },
  {
    name: 'American Peptides',
    address: 'americanpeptides.us',
    href: 'https://www.americanpeptides.us/',
    role: 'A research-peptide store that uses the plural name.',
    note: 'Its public site lists a Shreveport, Louisiana address. AmericanPeptide.com is not connected to it, does not fulfill its orders, and does not score it in the current supplier directory.',
  },
  {
    name: 'americanpeptides.com',
    address: 'americanpeptides.com',
    href: 'https://www.americanpeptides.com/',
    role: 'A domain name, not this reference.',
    note: 'On the check date the domain was listed for sale. A listing is not a store, a catalog, or an affiliation with this site.',
  },
  {
    name: 'American Peptide Company',
    address: 'Former manufacturer; later a Bachem business',
    role: 'A reagent maker, not a web store and not this site.',
    note: 'americanpeptide.com once hosted that company’s catalog URLs. Those old /commerce links now redirect into the current research catalog.',
  },
]

export const NAME_GUIDE_FAQS = [
  {
    q: 'Is AmericanPeptide.com the same as American Peptides?',
    a: 'No. AmericanPeptide.com is an independent research reference. American Peptides is a separate store at americanpeptides.us. This site does not sell peptides, take orders, or hold accounts for that store.',
  },
  {
    q: 'I searched for American Peptides. Where should I go?',
    a: 'If you wanted the store, use americanpeptides.us and the contact details on your receipt. If you wanted chemistry, sequences, trial records or a certificate explained, stay here and open the catalog, the Peptide Agent, or the COA decoder.',
  },
  {
    q: 'Is this the former American Peptide Company?',
    a: 'No. American Peptide Company was a California reagent manufacturer later acquired by Bachem. This site is a research reference. Old storefront URLs from that era redirect to the current catalog.',
  },
  {
    q: 'Does this site sell research peptides?',
    a: 'No. AmericanPeptide.com does not sell peptides or take orders. The US sourcing pages score a few suppliers on what they publish. American Peptides is not in that scored directory.',
  },
] as const

const NAME_GUIDE_QUERY =
  /^(american peptides?|americanpeptides?(?: us)?|american peptide company|apc peptides?)$/

/** True when a catalog search is a name mix-up, not a compound lookup. */
export function matchesNameGuideQuery(query: string): boolean {
  const normalized = query.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  return NAME_GUIDE_QUERY.test(normalized)
}
