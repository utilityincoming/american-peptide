// Compounding status under section 503A of the Federal Food, Drug, and Cosmetic Act.
//
// Distinguish advisory votes, conditional enforcement policies and final rules.
// None of those actions establishes product approval or clinical efficacy.
// SOURCES are carried per entry so the claim and its provenance travel
// together — the same discipline as lib/evidence and the verification manifest.

/** Editorial review date for everything in this file. Drives the visible stamp. */
export const REGULATORY_REVIEWED = '2026-12-13'

export type CompoundingStatus =
  | 'interim-policy'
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
  | 'approved-drug'
  | 'not-nominated'

export interface StatusStyle {
  label: string
  /** One line a reader can act on — what the status does and does not permit. */
  meaning: string
  tone: 'red' | 'amber' | 'green' | 'neutral'
}

export const STATUS_STYLES: Record<CompoundingStatus, StatusStyle> = {
  'interim-policy': {
    label: 'Conditional HHS enforcement discretion',
    meaning: 'The interim policy covers only the specified forms and circumstances.',
    tone: 'amber',
  },
  'outside-policy': {
    label: 'Outside the HHS interim peptide policy',
    meaning: 'The substance is absent from Appendix A.',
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

const HHS_INTERIM = {
  label: 'HHS — Interim peptide policy, Appendices A and B',
  url: 'https://www.hhs.gov/sites/default/files/hhs-503a-peptide-enforcement-discretion-policy-appendix-b.pdf',
}

const FDA_GLP1_COMPOUNDING = {
  label: 'FDA — Clarifying policies for compounders as GLP-1 supply stabilizes',
  url: 'https://www.fda.gov/drugs/drug-alerts-and-statements/fda-clarifies-policies-compounders-national-glp-1-supply-begins-stabilize',
}

const PCAC_DEC_2024 = {
  label: 'FDA — Pharmacy Compounding Advisory Committee, December 4, 2024',
  url: 'https://www.fda.gov/media/185642/download',
}

export const REGULATORY: RegulatoryEntry[] = [
  // ── Healing / repair ──────────────────────────────────────────────────────
  {
    slug: 'bpc-157',
    name: 'BPC-157',
    status: 'interim-policy',
    detail:
      'HHS identifies BPC-157 acetate in Appendix B. Its interim 503A policy applies only under specified conditions, including restrictions on form and route. It does not grant FDA approval or add the substance to the final bulks list.',
    since: '2026-10-30',
    source: HHS_INTERIM,
  },
  {
    slug: 'tb-500',
    name: 'TB-500',
    status: 'interim-policy',
    detail:
      'HHS identifies TB-500 acetate in Appendix B. Its interim 503A policy applies only under specified conditions, including restrictions on form and route. It does not grant FDA approval or add the substance to the final bulks list.',
    since: '2026-10-30',
    source: HHS_INTERIM,
  },
  {
    slug: 'kpv',
    name: 'KPV',
    status: 'interim-policy',
    detail:
      'HHS identifies KPV acetate in Appendix B. Its interim 503A policy applies only under specified conditions, including restrictions on form and route. It does not grant FDA approval or add the substance to the final bulks list.',
    since: '2026-10-30',
    source: HHS_INTERIM,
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
    status: 'interim-policy',
    detail:
      'HHS identifies MOTS-c acetate in Appendix B. Its interim 503A policy applies only under specified conditions, including restrictions on form and route. It does not grant FDA approval or add the substance to the final bulks list.',
    since: '2026-10-30',
    source: HHS_INTERIM,
  },
  {
    slug: 'semax',
    name: 'Semax',
    status: 'interim-policy',
    detail:
      'HHS identifies Semax free base in Appendix B. Its interim 503A policy applies only under specified conditions, including restrictions on form and route. It does not grant FDA approval or add the substance to the final bulks list.',
    since: '2026-10-30',
    source: HHS_INTERIM,
  },
  {
    slug: 'epitalon',
    name: 'Epitalon',
    status: 'interim-policy',
    detail:
      'HHS identifies epitalon acetate in Appendix B. Its interim 503A policy applies only under specified conditions, including restrictions on form and route. It does not grant FDA approval or add the substance to the final bulks list.',
    since: '2026-10-30',
    source: HHS_INTERIM,
  },
  {
    slug: 'dsip',
    name: 'DSIP',
    status: 'outside-policy',
    detail:
      'Neither DSIP nor its synonym emideltide appears in Appendix A of the HHS interim peptide policy. An advisory vote does not authorize compounding.',
    since: '2026-10-30',
    source: HHS_INTERIM,
  },

  // ── GH axis — the class that moved the other way ──────────────────────────
  {
    slug: 'ipamorelin',
    name: 'Ipamorelin',
    status: 'pcac-declined',
    detail:
      'The committee voted against adding ipamorelin free base and ipamorelin acetate to the 503A bulks list. The vote is advisory.',
    since: '2024-10-29',
    source: {
      label: 'FDA — October 2024 committee minutes',
      url: 'https://www.fda.gov/media/185412/download',
    },
  },
  {
    slug: 'cjc-1295-no-dac',
    name: 'CJC-1295 (no DAC)',
    status: 'pcac-declined',
    detail:
      'FDA proposed that the CJC-1295 salts and free bases, with and without DAC, not be included on the 503A bulks list. PCAC voted against inclusion on December 4, 2024.',
    since: '2024-12-04',
    source: PCAC_DEC_2024,
  },
  {
    slug: 'cjc-1295-with-dac',
    name: 'CJC-1295 (DAC)',
    status: 'pcac-declined',
    detail:
      'Covered by the same December 4, 2024 review and vote as the no-DAC form.',
    since: '2024-12-04',
    source: PCAC_DEC_2024,
  },
  {
    slug: 'mk-677',
    name: 'MK-677',
    status: 'category-2',
    detail:
      'FDA listed ibutamoren mesylate in Category 2 for 503B on December 29, 2022 and for 503A on September 29, 2023.',
    since: '2022-12-29',
    source: FDA_CAT2,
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
    status: 'pcac-declined',
    detail:
      'The committee voted against including AOD-9604 free base and acetate on the 503A bulks list.',
    since: '2024-12-04',
    source: PCAC_DEC_2024,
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
    slug: 'kisspeptin-10',
    name: 'Kisspeptin-10',
    status: 'category-2',
    detail: 'Remains on the Category 2 list for 503A compounding.',
    since: '2023-09-29',
    source: FDA_CAT2,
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
