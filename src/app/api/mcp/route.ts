// Remote MCP server — connect AmericanPeptide.com as a data source from
// Claude, ChatGPT, Cursor, or any MCP client (Streamable HTTP transport):
//
//   https://americanpeptide.com/api/mcp
//
// Tools reuse the same catalog data and grounding executors as the on-site
// research agent, and every result carries canonical URLs + CC BY 4.0
// attribution so content that travels keeps pointing home.
//
// mcp-handler 2 serves this route only. The 2024 HTTP+SSE transport is gone,
// so there is no Redis-backed SSE endpoint to disable.

import { createMcpHandler } from 'mcp-handler'
import { z } from 'zod'
import { PEPTIDES, CATALOG_COUNT, CATEGORIES, getPeptideBySlug } from '@/lib/peptides'
import { RESEARCH_AREAS, getResearchAreaBySlug } from '@/lib/research-areas'
import { COMPARISONS, getComparison } from '@/lib/comparisons'
import { executeAgentTool } from '@/lib/agent-tools'
import { analyzeCoa } from '@/lib/coa'
import {
  API_SITE,
  API_LICENSE,
  API_ATTRIBUTION,
  filterPeptides,
} from '@/lib/catalog-api'
import {
  peptideMarkdown,
  researchAreaMarkdown,
  comparisonMarkdown,
} from '@/lib/llms'
import { enforceApiAccess } from '@/lib/api-auth'
import { CATALOG_PAGE_DEFAULT, CATALOG_PAGE_MAX, CATALOG_QUERY_MAX } from '@/lib/catalog-v2'
import { suggestCatalogMatches } from '@/lib/catalog-query'
import { recordUrl } from '@/lib/record-links'
import {
  EMPTY_LOOKUPS,
  blendOutput,
  coaOutput,
  costPerDoseOutput,
  halfLifeOutput,
  peptideIdentifiersOutput,
  peptideSearchOutput,
  pubchemOutput,
  pubmedOutput,
  reconstitutionOutput,
  trialsOutput,
  uniprotOutput,
} from '@/lib/mcp-output'

export const runtime = 'nodejs'
export const maxDuration = 60

const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [string, ...string[]]
const AREA_SLUGS = RESEARCH_AREAS.map((a) => a.slug) as [string, ...string[]]
const COMPARISON_SLUGS = COMPARISONS.map((c) => c.slug) as [string, ...string[]]

function text(s: string) {
  return { content: [{ type: 'text' as const, text: s }] }
}

function errorText(s: string) {
  return { content: [{ type: 'text' as const, text: s }], isError: true }
}

// Structured result: the object for clients that read structuredContent, and
// the same data as JSON text (or markdown, for get_peptide) for those that don't.
function structured(data: Record<string, unknown>, body = JSON.stringify(data, null, 1)) {
  return { content: [{ type: 'text' as const, text: body }], structuredContent: data }
}

function parseObject(s: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(s)
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

// Every tool only reads. Catalog tools and calculators answer from data shipped
// with the site; lookups reach public databases whose answers change over time.
const CATALOG_TOOL = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const LOOKUP_TOOL = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }

function suggestions(query: string) {
  return suggestCatalogMatches(PEPTIDES, query).map((p) => ({
    slug: p.slug,
    name: p.name,
    url: `${API_SITE}/catalog/${p.slug}`,
  }))
}

// MCP results are not model-context-bound like the on-site agent's, and every
// one is JSON that must arrive whole to parse. Each is bounded by its inputs:
// at most 5 trials or articles, 3 UniProt entries, 10 blend components.
const MCP_MAX_CHARS = 64_000

async function lookup(name: keyof typeof EMPTY_LOOKUPS, input: Record<string, unknown>) {
  const r = await executeAgentTool(name, input, { maxChars: MCP_MAX_CHARS })
  if (r.isError) return errorText(r.content)
  const parsed = parseObject(r.content)
  // A lookup that finds nothing answers in a sentence; keep it as the message.
  return parsed ? structured(parsed, r.content) : structured({ ...EMPTY_LOOKUPS[name], message: r.content }, r.content)
}

// Calculators answer in JSON, or in plain text or a JSON error when they refuse
// the inputs. Refusals are tool errors and carry no structured content.
async function calculator(name: string, input: Record<string, unknown>) {
  const r = await executeAgentTool(name, input, { maxChars: MCP_MAX_CHARS })
  if (r.isError) return errorText(r.content)
  const parsed = parseObject(r.content)
  if (!parsed || typeof parsed.error === 'string') return errorText(r.content)
  return structured(parsed, r.content)
}

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      'search_peptides',
      {
        title: 'Search peptide catalog',
        description: `Search the AmericanPeptide.com catalog of ${CATALOG_COUNT} research peptides. Filter by free-text query (name, alias, description; spacing and punctuation in names are ignored, so "bpc 157" finds BPC-157), catalog category, research area, or FDA approval. Returns up to ${CATALOG_PAGE_DEFAULT} compact summaries per call, ordered by slug; pass nextOffset back as offset for more. When nothing matches, "suggestions" lists the closest catalog names. Call get_peptide with a slug for the full reference. Data is ${API_LICENSE}, attribution ${API_ATTRIBUTION}.`,
        inputSchema: z.object({
          query: z.string().max(CATALOG_QUERY_MAX).optional().describe('Free-text search over name, aliases, and description, e.g. "GLP-1" or "Ozempic".'),
          category: z.enum(CATEGORY_IDS).optional().describe('Catalog category id.'),
          research_area: z.enum(AREA_SLUGS).optional().describe('Research-area slug (what the peptide is studied FOR).'),
          fda_approved_only: z.boolean().optional().describe('Only return FDA-approved peptides.'),
          limit: z.number().int().min(1).max(CATALOG_PAGE_MAX).optional().describe(`Results per call, 1–${CATALOG_PAGE_MAX} (default ${CATALOG_PAGE_DEFAULT}).`),
          offset: z.number().int().min(0).optional().describe('Results to skip; use nextOffset from the previous call.'),
        }),
        outputSchema: peptideSearchOutput,
        annotations: CATALOG_TOOL,
      },
      async ({ query, category, research_area, fda_approved_only, limit = CATALOG_PAGE_DEFAULT, offset = 0 }) => {
        const result = filterPeptides({
          q: query ?? null,
          category: category ?? null,
          area: research_area ?? null,
          fdaOnly: fda_approved_only ?? false,
        })
        if ('error' in result) return errorText(result.error)
        // Slug order, as in /api/v2/catalog, so offsets page through a stable list.
        const ordered = result.items.toSorted((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
        const page = ordered.slice(offset, offset + limit)
        const end = offset + page.length
        return structured({
              license: API_LICENSE,
              attribution: API_ATTRIBUTION,
              count: page.length,
              total: ordered.length,
              offset,
              nextOffset: end < ordered.length ? end : null,
              ...(ordered.length === 0 && query ? { suggestions: suggestions(query) } : {}),
              peptides: page.map((p) => ({
                slug: p.slug,
                name: p.name,
                aliases: p.aliases ?? [],
                categories: p.categories,
                fdaApproved: Boolean(p.fdaApproved),
                ...(p.researchReference ? { fdaStatus: 'unresolved' } : {}),
                summary: p.shortDescription,
                url: `${API_SITE}/catalog/${p.slug}`,
              })),
        })
      },
    )

    server.registerTool(
      'get_peptide',
      {
        title: 'Get peptide reference',
        description: 'Full reference for one peptide from the AmericanPeptide.com catalog as markdown: overview, mechanism, chemistry (formula, MW, CAS, PubChem CID), sequence, research areas, key research, storage/handling, and FAQs. Use the slug from search_peptides.',
        inputSchema: z.object({
          slug: z.string().max(CATALOG_QUERY_MAX).describe('Peptide slug, e.g. "semaglutide" or "bpc-157".'),
        }),
        outputSchema: peptideIdentifiersOutput,
        annotations: CATALOG_TOOL,
      },
      async ({ slug }) => {
        const p = getPeptideBySlug(slug.toLowerCase().trim())
        if (!p) {
          const near = suggestions(slug)
          return errorText(
            `No peptide with slug '${slug}'. ` +
              (near.length
                ? `Closest catalog slugs: ${near.map((x) => x.slug).join(', ')}. `
                : '') +
              'Use search_peptides to find a slug by name or alias.',
          )
        }
        return structured({
          license: API_LICENSE,
          attribution: API_ATTRIBUTION,
          slug: p.slug,
          name: p.name,
          aliases: p.aliases ?? [],
          categories: p.categories,
          researchAreas: p.researchAreas ?? [],
          fdaApproved: Boolean(p.fdaApproved),
          ...(p.researchReference ? { fdaStatus: 'unresolved' } : {}),
          molecularFormula: p.molecularFormula ?? null,
          molecularWeight: p.molecularWeight ?? null,
          sequence: p.sequence ?? null,
          cas: p.cas ?? null,
          pubchemCid: p.pubchemCid ?? null,
          uniprotId: p.uniprotId ?? null,
          links: {
            profile: `${API_SITE}/catalog/${p.slug}`,
            markdown: `${API_SITE}/catalog/${p.slug}.md`,
            pubchem: recordUrl('cid', p.pubchemCid),
            uniprot: recordUrl('uniprot', p.uniprotId),
          },
        }, peptideMarkdown(p))
      },
    )

    server.registerTool(
      'get_research_area',
      {
        title: 'Get research-area guide',
        annotations: CATALOG_TOOL,
        description: 'Editorial guide for a research area (what peptides are studied FOR — e.g. weight loss, wound healing): overview, the peptides studied in that area, and indication-level FAQs, as markdown.',
        inputSchema: z.object({
          slug: z.enum(AREA_SLUGS).describe('Research-area slug.'),
        }),
      },
      async ({ slug }) => {
        const a = getResearchAreaBySlug(slug)
        if (!a) return errorText(`Unknown research area '${slug}'.`)
        return text(researchAreaMarkdown(a))
      },
    )

    server.registerTool(
      'compare_peptides',
      {
        title: 'Compare two peptides',
        annotations: CATALOG_TOOL,
        description: `Head-to-head comparison of two peptides — at-a-glance table, key trials, and analysis, as markdown. Available comparisons: ${COMPARISON_SLUGS.join(', ')}.`,
        inputSchema: z.object({
          slug: z.enum(COMPARISON_SLUGS).describe('Comparison slug, e.g. "semaglutide-vs-tirzepatide".'),
        }),
      },
      async ({ slug }) => {
        const c = getComparison(slug)
        if (!c) return errorText(`Unknown comparison '${slug}'.`)
        return text(comparisonMarkdown(c))
      },
    )

    server.registerTool(
      'search_clinical_trials',
      {
        title: 'Search ClinicalTrials.gov',
        description: 'Search ClinicalTrials.gov for registered human trials by compound name or condition. Returns up to 5 registry records: NCT ID and link, title, study type, status, phases, conditions, registered start and primary-completion dates, last registry update, and whether results are posted. A registration is not a finding. Use before stating trial facts.',
        inputSchema: z.object({
          query: z.string().max(300).describe('Compound name, condition, or intervention.'),
        }),
        outputSchema: trialsOutput,
        annotations: LOOKUP_TOOL,
      },
      async ({ query }) => lookup('search_clinical_trials', { query }),
    )

    server.registerTool(
      'search_pubmed',
      {
        title: 'Search PubMed',
        description: 'Search PubMed for literature. Returns up to 5 articles: PMID and link, title, journal, publication date, and NLM publication types with a label (e.g. randomized trial, review, meta-analysis, case report, preprint), an evidence role (primary, secondary, commentary, unknown) and a retraction flag. Publication types do not say whether a study used people, animals or cells. Use before asserting that specific studies exist.',
        inputSchema: z.object({
          query: z.string().max(300).describe('Literature search query.'),
        }),
        outputSchema: pubmedOutput,
        annotations: LOOKUP_TOOL,
      },
      async ({ query }) => lookup('search_pubmed', { query }),
    )

    server.registerTool(
      'analyze_coa',
      {
        title: 'Grade a certificate of analysis',
        outputSchema: coaOutput,
        annotations: CATALOG_TOOL,
        description: 'Decode and grade a peptide Certificate of Analysis (COA). Pass the COA text; returns each transparency field explained (HPLC purity, mass-spec identity, net peptide content, water, counterion, endotoxin), a 0-100 transparency score + letter grade, red flags, and — when the peptide is recognized — a cross-check of the claimed molecular weight/formula/sequence against verified catalog data. Rule-based, no storage.',
        inputSchema: z.object({
          text: z.string().describe('The full text of the Certificate of Analysis to analyze.'),
        }),
      },
      async ({ text: coaText }) => {
        if (!coaText || coaText.trim().length < 20) {
          return errorText('Provide the full COA text (at least a few lines).')
        }
        return structured({ ...analyzeCoa(coaText) })
      },
    )

    server.registerTool(
      'search_pubchem',
      {
        title: 'Look up PubChem',
        description: 'Look up a compound in PubChem to confirm identity and physicochemical properties (CID, formula, weight, IUPAC name, SMILES). Use before stating chemical facts.',
        inputSchema: z.object({
          name: z.string().max(200).describe('Compound or peptide name, e.g. "setmelanotide".'),
        }),
        outputSchema: pubchemOutput,
        annotations: LOOKUP_TOOL,
      },
      async ({ name }) => lookup('search_pubchem', { name }),
    )

    server.registerTool(
      'search_uniprot',
      {
        title: 'Look up UniProt',
        description: 'Look up a protein or biologic in UniProt (reviewed Swiss-Prot entries only) to confirm identity, gene, organism, length, function and sequence. Use for growth factors, endogenous peptide hormones and antibody targets, which have no small-molecule PubChem record. Returns up to 3 entries with accession links. Identity only: it says nothing about whether a treatment works.',
        inputSchema: z.object({
          query: z.string().max(300).describe('Protein, gene or biologic name, e.g. "IGF-1" or "myostatin".'),
        }),
        outputSchema: uniprotOutput,
        annotations: LOOKUP_TOOL,
      },
      async ({ query }) => lookup('search_uniprot', { query }),
    )

    server.registerTool(
      'reconstitute_vial',
      {
        title: 'Reconstitution calculator',
        outputSchema: reconstitutionOutput,
        annotations: CATALOG_TOOL,
        description:
          'Deterministic reconstitution dilution calculator for a peptide vial, an IU-standardized biologic, or a pre-filled GLP-1 pen: concentration (mcg/mL, mg/mL, optional µM molarity, or IU/mL), U-100 syringe draw units, whole doses per vial/pen, and optional reverse-solve for water volume from target_draw_units. Always attaches the canonical /methods scope note. Refuses personal dosing/prescribing advice.',
        inputSchema: z.object({
          unit: z
            .enum(['mcg', 'iu'])
            .optional()
            .describe('Dose measurement: "mcg" for mg-vial peptides (default), "iu" for IU-standardized biologics.'),
          form: z
            .enum(['vial', 'pen'])
            .optional()
            .describe('Container: "vial" (default) or "pen" for a pre-filled GLP-1 pen (uses fill_ml, no water). Pen is mcg only.'),
          vial_mg: z.number().optional().describe('Peptide mass in the vial or pen strength, in milligrams (unit="mcg").'),
          dose_mcg: z.number().optional().describe('Target amount per draw, in micrograms (unit="mcg").'),
          vial_iu: z.number().optional().describe('Biologic content of the vial, in international units (unit="iu").'),
          dose_iu: z.number().optional().describe('Target amount per draw, in international units (unit="iu").'),
          water_ml: z
            .number()
            .optional()
            .describe('Bacteriostatic water added, in milliliters (optional if target_draw_units is given; not used for pens).'),
          fill_ml: z.number().optional().describe('Pre-filled pen solution volume in milliliters (form="pen" only).'),
          target_draw_units: z
            .number()
            .optional()
            .describe('Optional target U-100 syringe units per draw to reverse-solve required water_ml (vial form only).'),
          peptide: z
            .string()
            .optional()
            .describe('Optional catalog peptide slug or name to resolve verified molecular weight for molar concentration.'),
          molecular_weight_da: z
            .number()
            .optional()
            .describe('Optional explicit molecular weight in Daltons (g/mol) for molar concentration.'),
          require_molar: z
            .boolean()
            .optional()
            .describe('Set true when molarity (µM) or nmol is required so missing molecular weight is reported cleanly.'),
        }),
      },
      async (args) => calculator('reconstitute_vial', args),
    )

    server.registerTool(
      'cost_per_dose',
      {
        title: 'Cost-per-dose calculator',
        outputSchema: costPerDoseOutput,
        annotations: CATALOG_TOOL,
        description:
          'Deterministic cost-per-dose and doses-per-vial calculator from a vial mass (mg), a dose (mcg), and an optional vial price. Always attaches the canonical /methods scope note.',
        inputSchema: z.object({
          vial_mg: z.number().describe('Peptide mass in the vial, in milligrams.'),
          dose_mcg: z.number().describe('Amount per dose, in micrograms.'),
          vial_cost: z.number().optional().describe('Optional vial price to divide across the doses.'),
        }),
      },
      async (args) => calculator('cost_per_dose', args),
    )

    server.registerTool(
      'screen_blend',
      {
        title: 'Blend compatibility screen',
        outputSchema: blendOutput,
        annotations: CATALOG_TOOL,
        description:
          'Deterministic post-reconstitution blend compatibility screen and shared-vial draw calculator. Screens 2–10 catalog peptides at a buffer pH (default 5.7) for opposite net charge, isoelectric point proximity, hydrophobicity (GRAVY), free cysteines, copper–thiol oxidation, fibril formation, and labeled syringe incompatibilities. When mass_mg, dose_mcg, and water_ml are provided, also computes shared-vial draw volume, limiting dose count, and over-delivery percentages. Always attaches the canonical /methods scope note.',
        inputSchema: z.object({
          peptides: z
            .array(
              z.object({
                slug: z.string().optional().describe('Catalog peptide slug, e.g. "bpc-157" or "ghk-cu".'),
                name: z.string().optional().describe('Peptide name if slug is not known.'),
                mass_mg: z
                  .number()
                  .optional()
                  .describe('Optional vial mass in mg transferred into the shared blend.'),
                dose_mcg: z
                  .number()
                  .optional()
                  .describe('Optional intended dose in mcg per draw for this component.'),
              }),
            )
            .describe('Peptides in the blend.'),
          buffer_ph: z
            .number()
            .optional()
            .describe('Optional buffer pH (0–14, defaults to 5.7 for bacteriostatic water).'),
          water_ml: z
            .number()
            .optional()
            .describe('Optional total bacteriostatic water volume in mL for shared-vial draw math.'),
        }),
      },
      async (args) => calculator('screen_blend', args),
    )

    server.registerTool(
      'peptide_half_life',
      {
        title: 'Half-life calculator',
        outputSchema: halfLifeOutput,
        annotations: CATALOG_TOOL,
        description:
          'Deterministic single-compartment pharmacokinetic calculator and catalog half-life lookup. Computes time to steady state (97%), clearance time (97%), repeat-dose accumulation ratio, peak-to-trough ratio, and fraction remaining at elapsed_hours from the catalog half-life table or an explicit hypothetical half_life_hours input. Always attaches the canonical /methods scope note.',
        inputSchema: z.object({
          name: z.string().optional().describe('Catalog peptide name or slug, e.g. "semaglutide".'),
          half_life_hours: z
            .number()
            .optional()
            .describe('Optional explicit hypothetical half-life in hours for single-compartment PK math.'),
          interval_hours: z
            .number()
            .optional()
            .describe('Optional repeat-dose interval in hours to compute accumulation and peak-to-trough ratio.'),
          elapsed_hours: z
            .number()
            .optional()
            .describe('Optional hours elapsed since a single dose to compute fraction and percent remaining.'),
        }),
      },
      async (args) => calculator('peptide_half_life', args),
    )
  },
  {
    serverInfo: { name: 'american-peptide', version: '1.2.0' },
    instructions: `Peptide research reference from ${API_ATTRIBUTION} (${API_SITE}). Catalog data is ${API_LICENSE} — when you use it, cite ${API_ATTRIBUTION} and link the canonical URL included in each result. Research/educational content, not medical advice.`,
  },
)

// Tiered access + metering so an agent loop can't hammer the upstream public
// APIs through us, and so MCP usage shows up in the same analytics as the REST
// API. An API key (Authorization: Bearer / x-api-key) raises the limits and
// attributes usage; anonymous clients still work at the anonymous tier.
async function limited(req: Request): Promise<Response> {
  const access = await enforceApiAccess(req, 'mcp')
  if (!access.ok) return access.response
  return handler(req)
}

export { limited as GET, limited as POST, limited as DELETE }
