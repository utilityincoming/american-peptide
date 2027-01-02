// Storage facts for the few compounds where something specific is known.
//
// Two separate clocks, never merged into one "use within" number:
//   · how long an opened vial stays safe to draw from — a contamination
//     question, set by the diluent and the number of entries, not by the peptide
//   · how fast the molecule itself breaks down in solution
//
// Most peptides get nothing from this file, and that silence is the design: a
// warning only means something if it is rare. An entry needs either an FDA
// label, a published study, or a documented degradation mechanism for that
// molecule — never a sequence motif alone, which flags two thirds of the
// catalog and tells a reader nothing.
//
// Deliberately excluded: generic "use within weeks" advice for peptides with no
// data, and any in-use window for research material, which is untested.

/** Where a claim comes from. Shown to the reader, because it changes its weight. */
export type StabilityBasis = 'label' | 'study' | 'mechanism'

export interface StabilityCitation {
  basis: StabilityBasis
  title: string
  url: string
}

/** An in-use window an approved product's label actually states. */
export interface LabelWindow {
  product: string
  window: string
  url: string
}

export interface FragileNote {
  /** What goes wrong, in one sentence. */
  reason: string
  /** What to do about it. */
  care: string
  citations: StabilityCitation[]
}

export interface StabilityRecord {
  /** In-use windows from approved products. Research vials carry no such testing. */
  labels: LabelWindow[]
  fragile?: FragileNote
}

const dailymed = (setid: string) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`
const pubmed = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`

const AQUEOUS_REVIEW: StabilityCitation = {
  basis: 'study',
  title: 'Designing formulation strategies for enhanced stability of therapeutic peptides in aqueous solutions',
  url: pubmed('36986796'),
}
const METAL_OXIDATION: StabilityCitation = {
  basis: 'mechanism',
  title: 'Chemical pathways of peptide degradation: metal-catalyzed oxidation of a histidine-containing peptide',
  url: pubmed('10990205'),
}
const FREEZING_PROTEINS: StabilityCitation = {
  basis: 'mechanism',
  title: 'Stability of proteins during freezing: human growth hormone as a case study',
  url: pubmed('28826220'),
}

const COPPER: FragileNote = {
  reason: 'The copper(II) complex drives oxidation of the peptide it is bound to, and light speeds it up.',
  care: 'Keep the solution cold and dark, limit air in the vial, and mix small volumes rather than storing a large one.',
  citations: [METAL_OXIDATION],
}

const FOLDED_PROTEIN: FragileNote = {
  reason: 'A folded protein, not a short peptide: freezing, shaking and warming can make it clump, which destroys activity without changing how the solution looks.',
  care: 'Keep it cold, never freeze the made-up solution, swirl rather than shake, and avoid repeated warming.',
  citations: [FREEZING_PROTEINS],
}

const RECORDS: Record<string, StabilityRecord> = {
  glucagon: {
    labels: [],
    fragile: {
      reason: 'Glucagon forms amyloid fibrils in solution on its own, which destroys its activity. Its label says to use it immediately after mixing.',
      care: 'Mix a dose only when it is needed. Do not keep a made-up solution for later.',
      citations: [
        { basis: 'label', title: 'Glucagon for Injection, USP — use reconstituted solution immediately', url: dailymed('15b49500-0aae-4e25-9a1d-709983233cc6') },
        { basis: 'study', title: 'AFM study of glucagon fibrillation via oligomeric structures', url: pubmed('21727528') },
      ],
    },
  },
  insulin: {
    labels: [],
    fragile: {
      reason: 'Insulin clumps when it gets warm or is shaken, and labels say to discard insulin that has been exposed to heat.',
      care: 'Keep it cold, protect it from heat and agitation, and discard it after a warm spell rather than judging by appearance.',
      citations: [{ basis: 'label', title: 'Humalog (insulin lispro) — discard insulin exposed to heat', url: dailymed('51d3dc11-52b9-4296-a2f4-58c770d4448d') }],
    },
  },
  somatropin: {
    labels: [
      { product: 'Norditropin', window: '4 weeks refrigerated, or 3 weeks at room temperature, after the first injection', url: dailymed('1058e17c-9261-459c-a3e6-fae38d196c14') },
      { product: 'Humatrope cartridges', window: '28 days refrigerated after mixing', url: dailymed('a774e1ae-3997-49ee-8b0e-99a2b315d409') },
    ],
    fragile: {
      ...FOLDED_PROTEIN,
      reason: 'A folded protein whose methionines oxidize, which in turn makes it clump. Its labels say not to freeze the made-up solution.',
      citations: [
        { basis: 'label', title: 'Norditropin — do not freeze', url: dailymed('1058e17c-9261-459c-a3e6-fae38d196c14') },
        { basis: 'study', title: 'Influence of methionine oxidation on the aggregation of recombinant human growth hormone', url: pubmed('23958317') },
      ],
    },
  },
  'igf-1': { labels: [], fragile: FOLDED_PROTEIN },
  'igf-1-lr3': { labels: [], fragile: FOLDED_PROTEIN },
  'igf-1-des': { labels: [], fragile: FOLDED_PROTEIN },
  'alpha-klotho': { labels: [], fragile: FOLDED_PROTEIN },
  'ghk-cu': { labels: [], fragile: COPPER },
  'ahk-cu': { labels: [], fragile: COPPER },
  ghk: {
    labels: [],
    fragile: {
      ...COPPER,
      reason: 'Copper-free GHK picks up copper from its surroundings, and the complex then drives oxidation of the peptide.',
    },
  },
  glow: { labels: [], fragile: COPPER },
  klow: { labels: [], fragile: COPPER },
  'klow-2': { labels: [], fragile: COPPER },
  elabela: {
    labels: [],
    fragile: {
      reason: 'Two methionines make this one oxidize readily in solution, and methionine sulfoxide is its characteristic impurity.',
      care: 'Keep air and light away from the solution, mix small volumes, and expect the powder to outlast the liquid by a wide margin.',
      citations: [AQUEOUS_REVIEW],
    },
  },
  hcg: {
    labels: [
      { product: 'Pregnyl', window: '60 days refrigerated after mixing', url: dailymed('1e94155f-19be-4944-b197-be4edbb4faf9') },
      { product: 'Novarel', window: '30 days refrigerated after mixing', url: dailymed('ac6918ff-9dc3-40d9-8619-54b26e4bdfc8') },
    ],
  },
  hmg: {
    labels: [{ product: 'Menopur', window: 'used immediately after mixing, with unused material discarded', url: dailymed('22c8db95-c3db-1770-8086-31356fbabe35') }],
  },
  teriparatide: {
    labels: [{ product: 'Forteo', window: '28 days after the first use of the pen', url: dailymed('aae667c5-381f-4f92-93df-2ed6158d07b0') }],
  },
  tesamorelin: {
    labels: [{ product: 'Egrifta WR', window: 'one mixed vial covers 7 days', url: dailymed('839334d3-8c1d-4c26-9036-2ab524a6ea75') }],
  },
  octreotide: {
    labels: [{ product: 'Sandostatin ampuls', window: 'opened just before use, with the rest discarded', url: dailymed('4e2c9856-1836-49f0-9472-4dbeeb408f39') }],
  },
}

/** Approved-product in-use windows, or an empty list. These are not research material. */
export function labelWindows(slug: string): LabelWindow[] {
  return RECORDS[slug]?.labels ?? []
}

/** A documented reason this compound keeps badly in solution, or undefined. */
export function fragileNote(slug: string): FragileNote | undefined {
  return RECORDS[slug]?.fragile
}

/** True when the catalog has something specific to say about this slug. */
export function hasStabilityNote(slug: string): boolean {
  const record = RECORDS[slug]
  return Boolean(record && (record.fragile || record.labels.length))
}

/** Slugs carrying a note, for tests and coverage checks. */
export function stabilitySlugs(): string[] {
  return Object.keys(RECORDS)
}

export const BASIS_LABEL: Record<StabilityBasis, string> = {
  label: 'FDA label',
  study: 'Published study',
  mechanism: 'Known mechanism',
}

/** The contamination clock, which is about the vial and not the peptide. */
export const VIAL_CLOCK =
  'Opened multi-dose vials are discarded within 28 days unless the manufacturer gives another date. That limit is about contamination, not whether the peptide is still intact.'
