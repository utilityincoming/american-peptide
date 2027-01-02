import { incretinFor } from './incretins'

/** SEO titles and descriptions. Descriptions stay near 140–160 characters. */

export const SUBPAGE_TITLE_TEMPLATE = '%s | AmericanPeptide'

/** Search results cut titles off at roughly 60 characters. */
export const SERP_TITLE_LIMIT = 60

/**
 * The document title for a page whose descriptive title may run long. When
 * "<title> | AmericanPeptide" would be cut off in search results, the title
 * falls back to its distinguishing name: the part before " — " (or " | ").
 * Use it for `metadata.title` only; Open Graph titles keep the full wording.
 */
export function fitTitle(full: string): string {
  const fits = (t: string) => SUBPAGE_TITLE_TEMPLATE.replace('%s', t).length <= SERP_TITLE_LIMIT
  if (fits(full)) return full
  return full.split(' — ')[0].split(' | ')[0].trim()
}

export const HOME_META = {
  title: 'American Peptide | Research Peptides, Data & Evidence',
  description:
    'An independent peptide reference, not a shop. Explore 100+ research peptide profiles, compare molecular data and review evidence linked to original sources.',
}

const FEATURED = new Set([
  'semaglutide',
  'tirzepatide',
  'retatrutide',
  'bpc-157',
  'tb-500',
  'ghk-cu',
  'tesamorelin',
  'ipamorelin',
])

const MONOGRAPH_DESCRIPTION: Record<string, string> = {
  cagrisema: 'Glemway (CagriSema) combines semaglutide and cagrilintide. See weight-loss results against semaglutide and tirzepatide, side effects and FDA approval details.',
  enicepatide: 'Review enicepatide (CT-388), a Phase 3 GIP and GLP-1 agonist. See weight-loss results under both estimands, side effects and source quality.',
  cagrilintide: 'Cagrilintide is a long-acting amylin analog, not a GLP-1. Compare it with pramlintide, review trial results and see its approval status as part of Glemway.',
  apitegromab: 'Review apitegromab (SRK-015), a myostatin antibody. Compare SMA motor function trials with separate research on lean mass during weight loss.',
  insulin: 'Explore the two-chain structure of human insulin, its role in glucose regulation and the source records behind the catalog entry.',
  dulaglutide: 'Explore dulaglutide as a GLP-1 receptor agonist, its fusion protein structure and the published research behind its clinical outcomes.',
  orforglipron: 'Learn how orforglipron differs from peptide GLP-1 receptor agonists. Review its small-molecule structure, clinical studies and regulatory sources.',
  carbetocin: 'Explore carbetocin as an oxytocin analogue. Review the research context, trial records and limits of the evidence on postpartum bleeding.',
  desmopressin: 'Review desmopressin and V2 receptor signaling. Compare the questions researchers ask about water balance and blood clotting in published studies.',
  terlipressin: 'Explore terlipressin, its relationship to vasopressin and the clinical evidence behind this analogue. Browse trial records and source publications.',
  lanreotide: 'Explore lanreotide as a somatostatin analogue, with linked studies on acromegaly and neuroendocrine tumors and a summary of the evidence.',
  octreotide: 'Review the structure and receptor activity of octreotide, a cyclic somatostatin analogue, alongside published studies and clinical trial records.',
  'met-enkephalin': 'Explore Met-enkephalin, an endogenous neuropeptide. Review research on opioid receptor signaling, study limitations and the original publications.',
  'substance-p': 'Explore the role of Substance P in neurokinin-1 signaling and distinguish research on the peptide from studies of receptor antagonists.',
  'apelin-13': 'Explore Apelin-13, an endogenous peptide involved in APJ receptor signaling, cardiovascular physiology, metabolic regulation, and skeletal muscle research.',
  semaglutide:
    'Semaglutide targets GLP-1 receptors. STEP-1 reported 14.9% mean weight loss at 68 weeks. Research sourcing requires a batch-specific COA for each lot.',
  tirzepatide:
    'Tirzepatide targets GIP and GLP-1. SURMOUNT-1 estimated 22.5% mean weight loss at 15 mg with adherence. Research sourcing requires a batch-specific COA.',
  retatrutide:
    'Retatrutide targets GIP, GLP-1 and glucagon receptors. TRIUMPH-4 reported 28.7% mean weight loss at 12 mg. Research sourcing requires a batch-specific COA.',
  'bpc-157':
    'BPC-157 data record: 15-residue sequence, formula, molecular weight, PubChem entry, registered trials and saved PubMed papers, each linked to its source.',
  'tb-500':
    'Explore the TB-500 sequence, its relationship to thymosin beta-4, and cited notes on actin-related research. Includes links to calculator and COA tools.',
  'ghk-cu':
    'Explore the GHK-Cu sequence, copper binding, and cited research on this copper peptide. The open reference links to the calculator and COA tools.',
  tesamorelin:
    'Review the tesamorelin sequence, GHRH receptor activity, and cited research findings. The open reference links to the peptide calculator and COA tools.',
  ipamorelin:
    'Review the ipamorelin sequence, ghrelin receptor activity, and cited evidence notes in an open peptide research reference with links to lab tools.',
}

export function isFeaturedMonograph(slug: string): boolean {
  return FEATURED.has(slug)
}

const REFERENCE_TITLES: Partial<Record<string, string>> = {
  apitegromab: 'Apitegromab (SRK-015) | Myostatin, SMA and Trial Evidence',
  'mk-677': 'MK-677 (Ibutamoren) — Research evidence',
  'nad-plus': 'NAD+ — Structure and biological function',
  orforglipron: 'Orforglipron — Structure and mechanism',
  insulin: 'Human insulin — Structure and function',
  cagrisema: 'CagriSema (Glemway) — Trials and approval',
  enicepatide: 'Enicepatide (CT-388) — Trial data',
  cagrilintide: 'Cagrilintide — Long-acting amylin analog',
  'bpc-157': 'BPC-157 — Sequence, mass and records',
  dulaglutide: 'Dulaglutide — GLP-1 receptor research',
  carbetocin: 'Carbetocin — Oxytocin analogue studies',
  desmopressin: 'Desmopressin — V2 receptor research',
  terlipressin: 'Terlipressin — Vasopressin analogue',
  lanreotide: 'Lanreotide — Somatostatin research',
  octreotide: 'Octreotide — Somatostatin analogue',
  'met-enkephalin': 'Met-enkephalin — Opioid receptor studies',
  'substance-p': 'Substance P — Neurokinin-1 signaling',
}

export function monographTitle(name: string, slug: string, hasSequence = false): string {
  const incretin = incretinFor(slug)
  if (incretin) return incretin.title
  if (slug === 'apelin-13') return 'Apelin-13 Peptide | APJ Receptor & Metabolic Research'
  if (REFERENCE_TITLES[slug]) return REFERENCE_TITLES[slug]
  if (!hasSequence) return `${name} — Research evidence`
  if (FEATURED.has(slug)) return `${name} — sequence, evidence, tools`
  return `${name} — sequence & mechanism`
}

export function monographDescription(slug: string, fallback: string): string {
  return MONOGRAPH_DESCRIPTION[slug] ?? trimDescription(fallback)
}

function trimDescription(text: string): string {
  const limit = 155
  if (text.length <= limit) return text

  const prefix = text.slice(0, limit)
  const lastSpace = prefix.lastIndexOf(' ')
  return `${lastSpace > 0 ? prefix.slice(0, lastSpace) : prefix.slice(0, -1)}…`
}

export const COMPARE = {
  href: '/catalog/compare',
  label: 'Compare Peptides Side by Side',
  description: 'Compare catalog records side by side and read guides on peptide mechanisms, trial evidence, and key differences.',
}

export const PEPTIDE_FORGE = {
  href: '/compounds/builder',
  label: 'PeptideForge',
  description: 'Build a peptide one amino acid at a time and earn XP by completing chemistry challenges.',
}

export const DESIGN_LAB = {
  href: '/tools/design-lab',
  label: 'Design Lab',
  description: 'Paste or load a peptide sequence to calculate mass, charge at a chosen pH, and other sequence properties.',
}

export const RESEARCH_WORKSPACE = {
  href: '/research-workspace',
  label: 'Research Workspace',
  description: 'Align catalog sequences, export comparison tables, monitor trial updates, and explore single-residue changes.',
}
