// Compounding status under section 503A of the Federal Food, Drug, and Cosmetic Act.
//
// Distinguish advisory votes, conditional enforcement policies and final rules.
// None of those actions establishes product approval or clinical efficacy.
// SOURCES are carried per entry so the claim and its provenance travel
// together — the same discipline as lib/evidence and the verification manifest.

/** Editorial review date for everything in this file. Drives the visible stamp. */
export const REGULATORY_REVIEWED = '2026-12-31'

export type CompoundingStatus =
  | 'hhs-policy'
  | 'outside-policy'
  | 'route-specific'
  | 'current-shortage'
  | 'ineligible'
  | 'discontinued-product'
  | 'copy-of-approved'
  | 'category-2'
  | 'removed-pending-rulemaking'
  | 'pcac-recommended'
  | 'pcac-declined'
  | 'proposed-exclusion'
  | 'approved-drug'
  | 'not-nominated'

export interface StatusStyle {
  label: string
  /** One line a reader can act on — what the status does and does not permit. */
  meaning: string
  tone: 'red' | 'amber' | 'green' | 'neutral'
}

export const STATUS_STYLES: Record<CompoundingStatus, StatusStyle> = {
  'hhs-policy': {
    label: 'Conditional HHS enforcement discretion',
    meaning: 'The final policy covers only the specified forms, made by state-licensed pharmacies under its conditions.',
    tone: 'amber',
  },
  'outside-policy': {
    label: 'Outside the HHS peptide policy',
    meaning: 'The substance is not among the six the policy covers.',
    tone: 'neutral',
  },
  'route-specific': {
    label: 'Category 1 excludes injectable GHK-Cu',
    meaning: 'FDA lists only non-injectable routes under its interim policy.',
    tone: 'amber',
  },
  'current-shortage': {
    label: 'Injection shortage listed',
    meaning: 'Shortage status can change and does not waive other compounding requirements.',
    tone: 'amber',
  },
  'ineligible': {
    label: 'Ineligible for compounding',
    meaning: 'FDA states that this substance cannot be used in compounding under federal law.',
    tone: 'red',
  },
  'discontinued-product': {
    label: 'Approved products discontinued',
    meaning: 'A discontinued listing alone cannot establish compounding eligibility.',
    tone: 'neutral',
  },
  'copy-of-approved': {
    label: 'Injection shortage resolved',
    meaning:
      'Restrictions on regular or inordinate compounding of essentially identical copies apply.',
    tone: 'green',
  },
  'category-2': {
    label: 'Category 2',
    meaning:
      'FDA identifies significant safety risks under the section specified in the record.',
    tone: 'red',
  },
  'removed-pending-rulemaking': {
    label: 'Removed from Category 2 — not yet permitted',
    meaning:
      'Off the safety-risk list, but not on the 503A bulks list. Compounding still requires rulemaking that has not occurred.',
    tone: 'amber',
  },
  'pcac-recommended': {
    label: 'Advisory committee recommended — rulemaking pending',
    meaning:
      'A non-binding PCAC majority favored 503A inclusion. FDA has not completed the rulemaking that would make compounding lawful.',
    tone: 'amber',
  },
  'pcac-declined': {
    label: 'Advisory committee voted against inclusion',
    meaning:
      'PCAC recommended against adding the substance to the 503A bulks list.',
    tone: 'red',
  },
  'proposed-exclusion': {
    label: 'FDA proposes to keep off the 503A bulks list',
    meaning:
      'A proposed rule open for comment, not a final decision. The substance is not on the list today.',
    tone: 'red',
  },
  'approved-drug': {
    label: 'FDA-approved drug',
    meaning:
      'An approved product with a label, an indication, and an established benefit-risk profile.',
    tone: 'green',
  },
  'not-nominated': {
    label: 'Not on the 503A bulks docket',
    meaning:
      'Not among the substances nominated and reviewed for 503A compounding.',
    tone: 'neutral',
  },
}

export interface RegulatoryEntry {
  /** Catalog slug. */
  slug: string
  name: string
  status: CompoundingStatus
  /** The specific, checkable fact behind the status. */
  detail: string
  /** ISO date of the action that set the current status. */
  since?: string
  source: { label: string; url: string }
}

export const FDA_CAT2 = {
  label: 'FDA — Certain Bulk Drug Substances That May Present Significant Safety Risks',
  url: 'https://www.fda.gov/drugs/human-drug-compounding/certain-bulk-drug-substances-use-compounding-may-present-significant-safety-risks',
}

// The Federal Register notice (FR Doc. 2026-26219) announces the final policy but
// does not name the substances, so entries cite an analysis that does. HHS's own
// PDF refuses automated requests and has not been read for this file.
const HHS_FINAL = {
  label: 'McDermott Will & Schulte — Final HHS peptide policy',
  url: 'https://www.mcdermottlaw.com/insights/hhs-finalizes-enforcement-discretion-policy-for-503a-peptide-compounding-by-pharmacies/',
}

const FDA_PROPOSED_RULE = {
  label: 'FDA — Proposed 503A bulks list rule, December 15, 2026',
  url: 'https://www.federalregister.gov/documents/2026/12/15/2026-25439/amendments-to-the-final-rule-regarding-the-list-of-bulk-drug-substances-that-can-be-used-to-compound',
}

/** Announced in the Federal Register on December 23, 2026 (91 FR 85409). */
const hhsDetail = (substance: string) =>
  `HHS announced its final 503A enforcement policy on December 23, 2026. It covers ${substance} made by state-licensed pharmacies under specified conditions, including limits on form and route. It does not grant FDA approval or add the substance to the 503A bulks list.`

const proposedDetail = (substance: string, vote: string) =>
  `FDA proposed on December 15, 2026 not to include ${substance} on the 503A bulks list. Comments close February 16, 2027. ${vote}`

const FDA_GLP1_COMPOUNDING = {
  label: 'FDA — Clarifying policies for compounders as GLP-1 supply stabilizes',
  url: 'https://www.fda.gov/drugs/drug-alerts-and-statements/fda-clarifies-policies-compounders-national-glp-1-supply-begins-stabilize',
}

export const REGULATORY: RegulatoryEntry[] = [
  // ── Healing / repair ──────────────────────────────────────────────────────
  {
    slug: 'bpc-157',
    name: 'BPC-157',
    status: 'hhs-policy',
    detail: hhsDetail('BPC-157 acetate'),
    since: '2026-12-23',
    source: HHS_FINAL,
  },
  {
    slug: 'tb-500',
    name: 'TB-500',
    status: 'hhs-policy',
    detail: hhsDetail('TB-500 acetate'),
    since: '2026-12-23',
    source: HHS_FINAL,
  },
  {
    slug: 'kpv',
    name: 'KPV',
    status: 'hhs-policy',
    detail: hhsDetail('KPV acetate'),
    since: '2026-12-23',
    source: HHS_FINAL,
  },
  {
    slug: 'ghk-cu',
    name: 'GHK-Cu',
    status: 'route-specific',
    detail:
      'FDA lists GHK-Cu in 503A Category 1 only for non-injectable routes. The nomination for injectable use was withdrawn. Category 1 indicates ongoing evaluation.',
    since: '2026-05-14',
    source: {
      label: 'FDA — 503A nomination categories',
      url: 'https://www.fda.gov/media/94155/download',
    },
  },
  {
    slug: 'mots-c',
    name: 'MOTS-c',
    status: 'hhs-policy',
    detail: hhsDetail('MOTS-c acetate'),
    since: '2026-12-23',
    source: HHS_FINAL,
  },
  {
    slug: 'semax',
    name: 'Semax',
    status: 'hhs-policy',
    detail: hhsDetail('Semax free base'),
    since: '2026-12-23',
    source: HHS_FINAL,
  },
  {
    slug: 'epitalon',
    name: 'Epitalon',
    status: 'hhs-policy',
    detail: hhsDetail('epitalon acetate'),
    since: '2026-12-23',
    source: HHS_FINAL,
  },
  {
    slug: 'dsip',
    name: 'DSIP',
    status: 'outside-policy',
    detail:
      'DSIP (emideltide) is not among the six peptides covered by the final HHS policy announced December 23, 2026. An advisory vote does not authorize compounding.',
    since: '2026-12-23',
    source: HHS_FINAL,
  },

  // ── GH axis — the class that moved the other way ──────────────────────────
  {
    slug: 'ipamorelin',
    name: 'Ipamorelin',
    status: 'proposed-exclusion',
    detail: proposedDetail('ipamorelin (free base) or ipamorelin acetate', 'FDA’s advisory committee voted against inclusion on October 29, 2024.'),
    since: '2026-12-15',
    source: FDA_PROPOSED_RULE,
  },
  {
    slug: 'cjc-1295-no-dac',
    name: 'CJC-1295 (no DAC)',
    status: 'proposed-exclusion',
    detail: proposedDetail('CJC-1295 (free base) or CJC-1295 acetate', 'FDA’s advisory committee voted against inclusion on December 4, 2024.'),
    since: '2026-12-15',
    source: FDA_PROPOSED_RULE,
  },
  {
    slug: 'cjc-1295-with-dac',
    name: 'CJC-1295 (DAC)',
    status: 'proposed-exclusion',
    detail: proposedDetail('CJC-1295 DAC as the free base, acetate or trifluoroacetate', 'FDA’s advisory committee voted against inclusion on December 4, 2024.'),
    since: '2026-12-15',
    source: FDA_PROPOSED_RULE,
  },
  {
    slug: 'mk-677',
    name: 'MK-677',
    status: 'proposed-exclusion',
    detail: proposedDetail('ibutamoren mesylate', 'FDA’s advisory committee voted against inclusion on October 29, 2024. FDA has also listed it in Category 2 for 503B since December 2022.'),
    since: '2026-12-15',
    source: FDA_PROPOSED_RULE,
  },
  {
    slug: 'ghrp-2',
    name: 'GHRP-2',
    status: 'category-2',
    detail:
      'FDA lists injectable and nasal GHRP-2 in Category 2 for 503B outsourcing facilities.',
    since: '2023-09-29',
    source: FDA_CAT2,
  },
  {
    slug: 'ghrp-6',
    name: 'GHRP-6',
    status: 'category-2',
    detail:
      'Remains in Category 2 for 503B outsourcing facilities on the current list.',
    since: '2023-09-29',
    source: FDA_CAT2,
  },
  {
    slug: 'aod-9604',
    name: 'AOD-9604',
    status: 'proposed-exclusion',
    detail: proposedDetail('AOD-9604 (free base) or AOD-9604 acetate', 'FDA’s advisory committee voted against inclusion on December 4, 2024.'),
    since: '2026-12-15',
    source: FDA_PROPOSED_RULE,
  },
  {
    slug: 'tesamorelin',
    name: 'Tesamorelin',
    status: 'approved-drug',
    detail:
      'Approved as Egrifta in 2010 for HIV-associated lipodystrophy. The compounding question does not arise in the same way for an approved product.',
    since: '2010-11-10',
    source: {
      label: 'FDA — Egrifta approval',
      url: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=022505',
    },
  },
  {
    slug: 'sermorelin',
    name: 'Sermorelin',
    status: 'discontinued-product',
    detail:
      'Drugs@FDA lists all Geref products under NDA 019863 and NDA 020443 as discontinued. This marketing status alone does not determine 503A eligibility.',
    source: {
      label: 'FDA — Geref applications',
      url: 'https://api.fda.gov/drug/drugsfda.json?search=application_number:NDA019863+OR+application_number:NDA020443&limit=2',
    },
  },

  // ── Metabolic — a different legal route entirely ──────────────────────────
  {
    slug: 'semaglutide',
    name: 'Semaglutide',
    status: 'copy-of-approved',
    detail:
      'FDA resolved the semaglutide injection shortage. The shortage-related period of enforcement discretion ended. Section 503A restricts regular or inordinate compounding of essentially identical copies of commercially available products.',
    since: '2025-02-21',
    source: FDA_GLP1_COMPOUNDING,
  },
  {
    slug: 'tirzepatide',
    name: 'Tirzepatide',
    status: 'copy-of-approved',
    detail:
      'FDA resolved the tirzepatide injection shortage. The shortage-related period of enforcement discretion ended. Section 503A restricts regular or inordinate compounding of essentially identical copies of commercially available products.',
    since: '2024-12-19',
    source: FDA_GLP1_COMPOUNDING,
  },
  {
    slug: 'liraglutide',
    name: 'Liraglutide',
    status: 'current-shortage',
    detail:
      'FDA lists liraglutide injection presentations with current shortage status. Availability varies by presentation. Check the current FDA record before relying on this snapshot.',
    source: {
      label: 'FDA — Liraglutide shortage records',
      url: 'https://api.fda.gov/drug/shortages.json?search=generic_name:liraglutide&limit=50',
    },
  },
  {
    slug: 'retatrutide',
    name: 'Retatrutide',
    status: 'ineligible',
    detail:
      'FDA states that retatrutide cannot be used in compounding under federal law. It has no FDA-approved drug product.',
    source: {
      label: 'FDA — Unapproved GLP-1 drugs',
      url: 'https://www.fda.gov/drugs/drug-alerts-and-statements/fdas-concerns-unapproved-glp-1-drugs-used-weight-loss',
    },
  },

  // ── Other ─────────────────────────────────────────────────────────────────
  {
    slug: 'thymosin-alpha-1',
    name: 'Thymosin Alpha-1',
    status: 'proposed-exclusion',
    detail: proposedDetail('thymosin alpha-1 (free base) or thymosin alpha-1 acetate', 'FDA’s advisory committee voted against inclusion on December 4, 2024.'),
    since: '2026-12-15',
    source: FDA_PROPOSED_RULE,
  },
  {
    slug: 'kisspeptin-10',
    name: 'Kisspeptin-10',
    status: 'proposed-exclusion',
    detail: proposedDetail('kisspeptin-10', 'FDA’s advisory committee voted against inclusion on October 29, 2024.'),
    since: '2026-12-15',
    source: FDA_PROPOSED_RULE,
  },
]

const BY_SLUG = new Map(REGULATORY.map((r) => [r.slug, r]))

export function regulatoryFor(slug: string): RegulatoryEntry | undefined {
  return BY_SLUG.get(slug)
}

/** Entries for a hub's compounds, in the order the hub lists them. */
export function regulatoryForAll(slugs: readonly string[]): RegulatoryEntry[] {
  return slugs.map((s) => BY_SLUG.get(s)).filter((r): r is RegulatoryEntry => r !== undefined)
}
