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
  title: 'American Peptide | Research Database & Comparison Tools',
  description:
    'Search peptide profiles, compare compounds side by side and explore molecular structures, clinical trial records and published studies with original sources.',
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
  'apelin-13': 'Explore Apelin-13, an endogenous peptide involved in APJ receptor signaling, cardiovascular physiology, metabolic regulation, and skeletal muscle research.',
  semaglutide:
    'Semaglutide targets GLP-1 receptors. STEP-1 reported 14.9% mean weight loss at 68 weeks. Research sourcing requires a batch-specific COA for each lot.',
  tirzepatide:
    'Tirzepatide targets GIP and GLP-1. SURMOUNT-1 estimated 22.5% mean weight loss at 15 mg with adherence. Research sourcing requires a batch-specific COA.',
  retatrutide:
    'Retatrutide targets GIP, GLP-1 and glucagon receptors. TRIUMPH-4 reported 28.7% mean weight loss at 12 mg. Research sourcing requires a batch-specific COA.',
  'bpc-157':
    'Review the BPC-157 sequence, proposed tissue repair mechanisms, and the scope of cited preclinical studies in an open peptide research reference.',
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

export function monographTitle(name: string, slug: string): string {
  const incretin = incretinFor(slug)
  if (incretin) return incretin.title
  if (slug === 'apelin-13') return 'Apelin-13 Peptide | APJ Receptor & Metabolic Research'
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
