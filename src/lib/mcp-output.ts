// Output schemas for the MCP server's structured results (src/app/api/mcp/route.ts).
//
// The SDK checks every successful result against its tool's schema and turns a
// mismatch into a tool error, so a schema that is too strict breaks a good
// answer. The rules here:
//   • Fields this site builds are typed exactly.
//   • Values that come from a public database are nullable.
//   • Every object is open (`.loose()`): a new field added later is not an error.
//   • Calculator results type only the stable fields every caller needs.
// src/app/api/mcp/route.test.ts sweeps the catalog through these schemas.

import { z } from 'zod'
import { PUBLICATION_GROUPS } from './publication-types'

const url = z.string().describe('Canonical https URL for the record.')
const nullableText = z.string().nullable()
const num = z.number().nullable().optional()

const attribution = {
  license: z.literal('CC BY 4.0').describe('License for catalog content. Cite the attribution and link the url.'),
  attribution: z.literal('AmericanPeptide.com'),
}

// ── Catalog ────────────────────────────────────────────────────────────────

const catalogLink = z.object({
  slug: z.string(),
  name: z.string(),
  url,
}).loose()

export const peptideSearchOutput = z.object({
  ...attribution,
  count: z.number().int().describe('Results in this page.'),
  total: z.number().int().describe('Results across all pages.'),
  offset: z.number().int(),
  nextOffset: z.number().int().nullable().describe('Pass back as offset for the next page; null on the last page.'),
  suggestions: z.array(catalogLink).optional().describe('Closest catalog names, present only when nothing matched.'),
  peptides: z.array(z.object({
    slug: z.string().describe('Stable catalog identifier; pass to get_peptide.'),
    name: z.string(),
    aliases: z.array(z.string()),
    categories: z.array(z.string()),
    fdaApproved: z.boolean(),
    fdaStatus: z.literal('unresolved').optional().describe('Present when approval status has not been settled for this record.'),
    summary: z.string(),
    url,
  }).loose()),
}).loose()

export const peptideIdentifiersOutput = z.object({
  ...attribution,
  slug: z.string(),
  name: z.string(),
  aliases: z.array(z.string()),
  categories: z.array(z.string()),
  researchAreas: z.array(z.string()),
  fdaApproved: z.boolean(),
  fdaStatus: z.literal('unresolved').optional(),
  molecularFormula: nullableText,
  molecularWeight: z.number().nullable().describe('Daltons (g/mol).'),
  sequence: nullableText,
  cas: nullableText,
  pubchemCid: z.number().int().nullable(),
  uniprotId: nullableText,
  links: z.object({
    profile: url,
    markdown: url,
    pubchem: url.nullable(),
    uniprot: url.nullable(),
  }).loose(),
}).loose().describe('Identifiers for the peptide. The prose reference is the markdown text content.')

// ── Lookups ────────────────────────────────────────────────────────────────

const emptyNote = z.string().optional().describe('Present when the database returned no match.')

export const pubmedOutput = z.object({
  source: z.literal('PubMed'),
  note: z.string().optional(),
  message: emptyNote,
  count: z.number().int(),
  articles: z.array(z.object({
    pmid: z.string(),
    title: nullableText,
    source: nullableText.describe('Journal.'),
    pubdate: nullableText.describe('Journal publication date, not the date the study ran.'),
    publicationTypes: z.array(z.string()).describe('NLM publication types, minus funding and language tags.'),
    publicationLabel: z.string(),
    publicationGroup: z.enum(PUBLICATION_GROUPS),
    evidenceRole: z.enum(['primary', 'secondary', 'commentary', 'unknown'])
      .describe('primary reports its own data; secondary reviews other studies. Says nothing about whether the study used people, animals or cells.'),
    retracted: z.literal(true).optional(),
    authors: z.array(z.string()),
    url: url.nullable(),
  }).loose()),
}).loose()

export const trialsOutput = z.object({
  source: z.literal('ClinicalTrials.gov'),
  recordType: z.literal('registry record').optional(),
  note: z.string().optional(),
  message: emptyNote,
  count: z.number().int(),
  studies: z.array(z.object({
    nctId: nullableText,
    title: nullableText,
    studyType: nullableText.describe('INTERVENTIONAL, OBSERVATIONAL or EXPANDED_ACCESS, as registered.'),
    status: nullableText,
    phases: z.array(z.string()),
    conditions: z.array(z.string()),
    startDate: nullableText,
    primaryCompletionDate: nullableText,
    lastUpdated: nullableText.describe('When the registry record last changed.'),
    hasResults: z.boolean().nullable(),
    url: url.nullable(),
  }).loose()),
}).loose()

export const pubchemOutput = z.object({
  source: z.literal('PubChem'),
  message: emptyNote,
  recordType: z.literal('database record').optional(),
  cid: z.number().int().nullable(),
  molecularFormula: nullableText,
  molecularWeight: nullableText.describe('As PubChem reports it: a decimal string, in g/mol.'),
  iupacName: nullableText,
  smiles: nullableText,
  url: url.nullable(),
}).loose()

export const uniprotOutput = z.object({
  source: z.literal('UniProt'),
  recordType: z.literal('database record').optional(),
  message: emptyNote,
  count: z.number().int(),
  entries: z.array(z.object({
    accession: nullableText,
    name: nullableText,
    gene: nullableText,
    organism: nullableText,
    length: z.number().int().nullable(),
    function: nullableText,
    sequence: nullableText.describe('First 120 residues; longer sequences end with an ellipsis.'),
    url: url.nullable(),
  }).loose()),
}).loose()

/** What a lookup returns as structured content when the database has no match. */
export const EMPTY_LOOKUPS = {
  search_pubmed: { source: 'PubMed', count: 0, articles: [] },
  search_clinical_trials: { source: 'ClinicalTrials.gov', recordType: 'registry record', count: 0, studies: [] },
  search_pubchem: { source: 'PubChem', recordType: 'database record', cid: null, molecularFormula: null, molecularWeight: null, iupacName: null, smiles: null, url: null },
  search_uniprot: { source: 'UniProt', recordType: 'database record', count: 0, entries: [] },
} as const

// ── Calculators ────────────────────────────────────────────────────────────

const calculatorBase = {
  scope_note: z.string().describe('What the arithmetic does and does not establish. Show it with the result.'),
  note: z.string().optional(),
}

export const reconstitutionOutput = z.object({
  source: z.literal('reconstitution'),
  ...calculatorBase,
  unit: z.enum(['mcg', 'iu']),
  form: z.enum(['vial', 'pen']),
  waterMl: num,
  drawMl: num,
  drawUnitsU100: num.describe('U-100 insulin-syringe units per draw.'),
  concentrationMcgPerMl: num,
  concentrationMgPerMl: num,
  concentrationIuPerMl: num,
  wholeDosesPerVial: num,
  wholeDosesPerPen: num,
  solvedWaterMl: num.describe('Water volume solved from target_draw_units.'),
  molecularWeightDa: num,
  molarConcentrationUmolPerL: num,
  doseNmol: num,
}).loose()

export const costPerDoseOutput = z.object({
  source: z.literal('cost-per-dose'),
  ...calculatorBase,
  dosesPerVial: num,
  wholeDosesPerVial: num,
  costPerDose: num,
}).loose()

const blendFlag = z.object({
  level: z.string().describe('warn or info.'),
  code: z.string(),
  title: z.string(),
  detail: z.string(),
}).loose()

export const blendOutput = z.object({
  source: z.literal('blend-screen'),
  ...calculatorBase,
  pH: z.number(),
  peptides: z.array(z.object({
    slug: nullableText,
    name: z.string(),
    hasSequence: z.boolean(),
    charge: num,
    pi: num,
    gravy: num,
    cysteines: num,
  }).loose()),
  flags: z.array(blendFlag),
  unresolved: z.array(z.string()).describe('Names that matched no catalog record.'),
  handlingNotes: z.array(blendFlag),
  sharedVialDraw: z.object({}).loose().optional().describe('Present when mass, dose and water were given.'),
}).loose()

export const halfLifeOutput = z.object({
  source: z.literal('pharmacokinetics'),
  ...calculatorBase,
  name: nullableText.optional(),
  slug: nullableText.optional(),
  halfLifeHours: z.union([z.number(), z.object({ low: z.number(), high: z.number() }).loose()]).nullable().optional()
    .describe('A single value, or the low–high range the source reports.'),
  halfLifeMidpointHours: num,
  hoursToSteadyState: num,
  hoursToClear: num,
  accumulationRatio: num,
  peakTroughRatio: num,
  fractionRemaining: num,
  percentRemaining: num,
  sourceNote: nullableText.optional(),
  page: url.nullable().optional(),
}).loose()

export const coaOutput = z.object({
  detectedPeptide: z.object({ slug: z.string(), name: z.string() }).loose().nullable(),
  fields: z.array(z.object({
    key: z.string(),
    label: z.string(),
    found: z.boolean(),
    status: z.string(),
  }).loose()),
  redFlags: z.array(z.string()),
  missing: z.array(z.string()),
  score: z.object({
    points: z.number(),
    max: z.number(),
    percent: z.number(),
    grade: z.string(),
  }).loose(),
}).loose()
