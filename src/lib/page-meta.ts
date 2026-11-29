/** SEO titles and descriptions. Descriptions stay near 140–160 characters. */

export const HOME_META = {
  title: 'Cited US Peptide Research Reference | American Peptide',
  description:
    'Open peptide catalog, reconstitution calculator, and an AI agent drawing on PubChem, UniProt, ClinicalTrials.gov, and PubMed for citation-backed answers.',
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
  semaglutide:
    'Semaglutide sequence, GLP-1 mechanism, and cited trial evidence in one research reference, with calculator and COA tools. Not a store. Research use only.',
  tirzepatide:
    'Tirzepatide sequence, dual GIP/GLP-1 mechanism, and cited trial evidence in one research reference, with lab tools. Not a store. Research use only.',
  retatrutide:
    'Retatrutide sequence, triple-agonist mechanism, and cited trial evidence in one research reference, with lab tools. Not a store. Research use only.',
  'bpc-157':
    'BPC-157 sequence, proposed repair mechanisms, and cited preclinical notes in one research reference, with lab tools. Not a store. Research use only.',
  'tb-500':
    'TB-500 sequence, actin-related research, and cited evidence notes in one research reference, with calculator and COA tools. Not a store. Research use only.',
  'ghk-cu':
    'GHK-Cu sequence, copper-peptide research, and cited evidence notes in one research reference, with COA and calculator tools. Not a store. Research use only.',
  tesamorelin:
    'Tesamorelin sequence, GHRH mechanism, and cited evidence notes in one research reference, with calculator and COA tools. Not a store. Research use only.',
  ipamorelin:
    'Ipamorelin sequence, ghrelin-receptor research, and cited evidence notes in one research reference, with lab tools. Not a store. Research use only.',
}

export function isFeaturedMonograph(slug: string): boolean {
  return FEATURED.has(slug)
}

export function monographTitle(name: string, slug: string): string {
  if (FEATURED.has(slug)) return `${name} — sequence, evidence, tools`
  return `${name} — sequence & mechanism`
}

export function monographDescription(slug: string, fallback: string): string {
  return MONOGRAPH_DESCRIPTION[slug] ?? trimDescription(fallback)
}

function trimDescription(text: string): string {
  const suffix = ' Cited research reference, not a store.'
  const room = 160 - suffix.length
  const base = text.length <= room ? text : `${text.slice(0, room - 1).trimEnd()}…`
  const combined = `${base}${suffix}`
  return combined.length <= 165 ? combined : combined.slice(0, 160)
}

export const COMPARE = {
  href: '/catalog/compare',
  label: 'Compare Catalog Peptides',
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
