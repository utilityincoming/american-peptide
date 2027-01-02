// Catalog taxonomy: the small, data-free part of the peptide catalog
// (categories, synthesis vocabulary, browse spotlight). Kept apart from
// peptides.ts so client components can import these without bundling the
// ~600 KB catalog records. peptides.ts re-exports everything here.

export type PeptideCategory =
  | 'metabolic'
  | 'growth-hormone'
  | 'healing-repair'
  | 'cognitive'
  | 'longevity'
  | 'cosmetic'
  | 'reproductive'
  | 'immune'
  | 'mitochondrial'
  | 'bioregulator'
  | 'peptide-hormone'

export interface CategoryMeta {
  id: PeptideCategory
  label: string
  blurb: string
}

/**
 * Controlled vocabulary of synthetic structural features — the things about a
 * sequence that actually shape how it is made and purified. Powers the catalog
 * "what makes it hard to make" facet and the detail-page chips.
 */
export type SyntheticFeature =
  | 'Disulfide bridge'
  | 'Multiple disulfides'
  | 'C-terminal amide'
  | 'N-terminal acetylation'
  | 'N-terminal cap'
  | 'Fatty-acid acylation'
  | 'Albumin-binding linker'
  | 'Cyclic / lactam'
  | 'D-amino acid'
  | 'Unnatural residue'
  | 'Copper complex'
  | 'Glycosylated'
  | 'Recombinant protein'
  | 'Monoclonal antibody'
  | 'Antibody–peptide conjugate'
  | 'Tissue extract'
  | 'Small molecule'

/** Relative difficulty of synthesizing and purifying a peptide to a genuine spec. */
export type SynthesisDifficulty = 'standard' | 'moderate' | 'demanding'

export const SYNTHESIS_DIFFICULTY_LABEL: Record<SynthesisDifficulty, string> = {
  standard: 'Standard',
  moderate: 'Moderate',
  demanding: 'Demanding',
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'metabolic',       label: 'Metabolic',        blurb: 'GLP-1 / GIP / glucagon agonists and adipose-targeting peptides.' },
  { id: 'growth-hormone',  label: 'Growth Hormone',   blurb: 'GHRH analogs, GHRPs, and growth hormone secretagogues.' },
  { id: 'healing-repair',  label: 'Healing & Repair', blurb: 'Tissue repair, angiogenesis, and regenerative peptides.' },
  { id: 'cognitive',       label: 'Cognitive',        blurb: 'Nootropics, neurotrophics, and synaptic modulators.' },
  { id: 'longevity',       label: 'Longevity',        blurb: 'Senolytics, telomere, and aging-axis peptides.' },
  { id: 'cosmetic',        label: 'Cosmetic',         blurb: 'Pigmentation, hair, and skin-targeting peptides.' },
  { id: 'reproductive',    label: 'Reproductive',     blurb: 'HPG-axis, kisspeptin, and reproductive hormones.' },
  { id: 'immune',          label: 'Immune',           blurb: 'Thymic peptides and immunomodulators.' },
  { id: 'mitochondrial',   label: 'Mitochondrial',    blurb: 'Mitochondrial bioenergetics and NAD+ axis.' },
  { id: 'bioregulator',    label: 'Bioregulators',    blurb: 'Short peptide bioregulators (Khavinson peptides) — tissue-specific gene-regulatory peptides.' },
  { id: 'peptide-hormone', label: 'Peptide Hormones',  blurb: 'How hormone sequences become manufacturable synthetic drugs — analog engineering, disulfides, acylation, and why purity is hard.' },
]

/**
 * Catalog browse rank. These lead every forward-facing grid; everything else
 * follows CATEGORIES order, then name, so a newly appended seed cannot jump
 * the first screen just by where it was typed.
 */
export const BROWSE_SPOTLIGHT = [
  'semaglutide',
  'tirzepatide',
  'retatrutide',
  'bpc-157',
  'pt-141',
  'ghk-cu',
  'mots-c',
  'epitalon',
] as const
