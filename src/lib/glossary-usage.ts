// Server-only enrichment for /glossary/[slug] pages.
//
// A glossary page is only worth indexing when it says more than a two-sentence
// definition. This module assembles the extra material each term has:
//   - its long-form explainer (GLOSSARY_EXTENDED), and
//   - verbatim sentences from catalog monographs that use the term, so a reader
//     sees the concept in context and follows it into the catalog.
// It also decides indexability from that material: a term whose page still
// falls under MIN_INDEXABLE_WORDS is served `noindex, follow` and left out of
// the sitemap until someone writes more for it. Search Console flagged the thin
// pages as "Crawled - currently not indexed", and a large thin section weighs
// on how the whole site is assessed.
//
// Imports the full catalog: use from server components and the sitemap only,
// never from a 'use client' module.

import { GLOSSARY, type GlossaryTerm } from './glossary'
import { GLOSSARY_EXTENDED } from './glossary-extended'
import { LISTED_PEPTIDES, PEPTIDES, type Peptide } from './peptides'

/**
 * Words of term-specific prose a page needs before it may be indexed. A bare
 * definition runs ~25–80 words; a definition plus a two-paragraph explainer
 * clears this, so it effectively means "has a written explainer".
 */
export const MIN_INDEXABLE_WORDS = 120

const analyticalValidation = {
  label: 'ICH Q2(R2) · Validation of analytical procedures, section 3.1',
  href: 'https://database.ich.org/sites/default/files/ICH_Q2%28R2%29_Guideline_2023_1130.pdf',
}

const studyDesign = {
  label: 'ClinicalTrials.gov · Study design and outcome measures',
  href: 'https://clinicaltrials.gov/policy/protocol-definitions',
}
const trialReporting = {
  label: 'CONSORT 2025 · Reporting randomized trials',
  href: 'https://pubmed.ncbi.nlm.nih.gov/40228499/',
}
const stepOne = {
  label: 'ClinicalTrials.gov · STEP 1 study record and results',
  href: 'https://clinicaltrials.gov/study/NCT03548935',
}

export const glossarySources: Partial<Record<string, { label: string; href: string }[]>> = {
  'clinical-phase': [
    { label: 'FDA · Phases of clinical research', href: 'https://www.fda.gov/patients/drug-development-process/step-3-clinical-research' },
    studyDesign,
  ],
  endpoint: [studyDesign, stepOne],
  'randomized-controlled-trial': [studyDesign, trialReporting],
  placebo: [stepOne, { label: 'STEP 1 · Published trial report', href: 'https://pubmed.ncbi.nlm.nih.gov/33567185/' }],
  'double-blind': [studyDesign, trialReporting],
  'adverse-event': [
    { label: 'FDA · What is a serious adverse event?', href: 'https://www.fda.gov/safety/reporting-serious-problems-fda/what-serious-adverse-event' },
    { label: 'ClinicalTrials.gov · Results and adverse event definitions', href: 'https://clinicaltrials.gov/policy/results-definitions' },
  ],
  'lipid-metabolism': [
    { label: 'MedlinePlus · Cholesterol levels and lipid panels', href: 'https://medlineplus.gov/lab-tests/cholesterol-levels/' },
    { label: 'SURPASS-3 MRI · Liver fat and abdominal adipose tissue', href: 'https://pubmed.ncbi.nlm.nih.gov/35468325/' },
  ],
  'blood-brain-barrier': [
    { label: 'Daneman and Prat · The blood–brain barrier', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4292164/' },
  ],
  fibroblast: [
    { label: 'Fibroblasts and their roles in wound healing', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10461395/' },
  ],
  telomere: [
    { label: 'National Human Genome Research Institute · Telomere', href: 'https://www.genome.gov/genetics-glossary/Telomere' },
    { label: 'Telomere length as a marker of biological age', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7859450/' },
  ],
  coa: [{
    label: 'ICH Q7 · Certificates of analysis, section 11.4',
    href: 'https://database.ich.org/sites/default/files/Q7_Guideline.pdf',
  }, analyticalValidation],
  hplc: [analyticalValidation],
  'mass-spectrometry': [analyticalValidation],
  pegylation: [
    { label: 'Chemistry for peptide and protein PEGylation', href: 'https://pubmed.ncbi.nlm.nih.gov/12052709/' },
    { label: 'PEGylation of biopharmaceuticals · Chemistry and nonclinical safety review', href: 'https://pubmed.ncbi.nlm.nih.gov/26869412/' },
  ],
}

/** Most catalog excerpts shown on one term page. */
export const MAX_CATALOG_USAGES = 4

export interface CatalogUsage {
  slug: string
  name: string
  sentence: string
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z(“"])/)
    .map((s) => s.trim())
    .filter(Boolean)
}

// Long names match case-insensitively; short ones (NAD+, INN, Da, TLR) only in
// their exact case, so "inn" inside prose or "da" never counts as a mention.
function termMatchers(term: GlossaryTerm): RegExp[] {
  const names = [term.term, ...(term.aliases ?? []), ...(term.abbr ? [term.abbr] : [])]
  return [...new Set(names)].map(
    (n) => new RegExp(`(?<![\\w-])${escapeRegExp(n)}(?![\\w-])`, n.length > 4 ? 'i' : ''),
  )
}

function monographText(p: Peptide): string[] {
  return [p.description, p.mechanism, ...(p.background ?? []), ...(p.keyResearch ?? [])].filter(
    (t): t is string => Boolean(t),
  )
}

// Catalog order: compounds the term already cross-links first, then the
// browsable catalog, then unlisted reference monographs.
function candidateOrder(term: GlossaryTerm): Peptide[] {
  const related = new Set(term.relatedPeptides ?? [])
  const first = PEPTIDES.filter((p) => related.has(p.slug))
  const listed = LISTED_PEPTIDES.filter((p) => !related.has(p.slug))
  const rest = PEPTIDES.filter((p) => p.unlisted && !related.has(p.slug))
  return [...first, ...listed, ...rest]
}

const usageCache = new Map<string, CatalogUsage[]>()

/** Up to MAX_CATALOG_USAGES catalog sentences that use the term, one per compound. */
export function getCatalogUsages(term: GlossaryTerm): CatalogUsage[] {
  const cached = usageCache.get(term.slug)
  if (cached) return cached
  const matchers = termMatchers(term)
  const seen = new Set<string>()
  const usages: CatalogUsage[] = []
  for (const p of candidateOrder(term)) {
    if (usages.length >= MAX_CATALOG_USAGES) break
    const sentence = monographText(p)
      .flatMap(sentences)
      .find((s) => {
        const n = wordCount(s)
        return n >= 10 && n <= 55 && !seen.has(s) && matchers.some((m) => m.test(s))
      })
    if (!sentence) continue
    seen.add(sentence)
    usages.push({ slug: p.slug, name: p.name, sentence })
  }
  usageCache.set(term.slug, usages)
  return usages
}

export function getExtendedParagraphs(term: GlossaryTerm): string[] {
  return GLOSSARY_EXTENDED[term.slug] ?? []
}

/** Term-specific words on the page: definition, explainer and catalog excerpts. */
export function glossaryPageWords(term: GlossaryTerm): number {
  return (
    wordCount(term.definition) +
    getExtendedParagraphs(term).reduce((n, p) => n + wordCount(p), 0) +
    getCatalogUsages(term).reduce((n, u) => n + wordCount(u.sentence), 0)
  )
}

export function isGlossaryTermIndexable(term: GlossaryTerm): boolean {
  return glossaryPageWords(term) >= MIN_INDEXABLE_WORDS
}

export const INDEXABLE_GLOSSARY: GlossaryTerm[] = GLOSSARY.filter(isGlossaryTermIndexable)
