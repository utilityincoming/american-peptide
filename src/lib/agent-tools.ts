// Grounding tools for the research agent. Each tool queries a free public
// database (no API key) so the model can verify factual claims instead of
// recalling them. Every executor has a hard timeout, reads at most
// MAX_UPSTREAM_BYTES of an upstream body, and truncates its output, so a slow or
// oversized upstream response cannot stall the request, exhaust memory, or blow
// up model context / cost.

import {
  computeBlend,
  computeCoaGrade,
  computeCostPerDose,
  computePharmacokinetics,
  computeReconstitution,
  computeVendorRank,
} from '@/lib/agent-compute'
import { createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { cachedLookup } from '@/lib/kv'
import { pubchemFetch } from '@/lib/pubchem-fetch'
import { evidenceModels, parsePubmedXml, selectPassage } from './agent-evidence'
import { readJsonCapped, readTextCapped, JsonTooLarge } from '@/lib/json-capped'
import { IDENTIFIER_PATTERNS, recordUrl } from '@/lib/record-links'
import { evidenceRole, meaningfulPublicationTypes, publicationGroup, publicationLabel } from '@/lib/publication-types'

export interface AgentTool {
  name: string
  description: string
  input_schema: Record<string, unknown>
}

// Descriptions are prescriptive about WHEN to call — Fable 5 reaches for tools
// conservatively, so the trigger condition lives in each description.
export const AGENT_TOOLS: AgentTool[] = [
  {
    name: 'search_pubchem',
    description:
      'Look up a chemical compound or peptide in PubChem to confirm its identity and physicochemical properties (PubChem CID, molecular formula, molecular weight, IUPAC name, SMILES). Call this whenever the user asks about a specific named compound and you are about to state its formula, weight, or chemical identity — verify with this tool rather than recalling values from memory.',
    input_schema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Compound or peptide name to search, e.g. "setmelanotide" or "melanotan II".',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'search_clinical_trials',
    description:
      'Search ClinicalTrials.gov for registered human clinical trials by compound name or condition. Call this whenever the user asks about trial status, phase, or whether trials exist for a compound or indication, before stating any clinical-trial facts.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search term: compound name, condition, or intervention.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'search_pubmed',
    description:
      'Search PubMed for published peer-reviewed literature. Call this when the user asks what published research or evidence exists for a compound or claim, or before asserting that specific studies were published.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Literature search query.' },
      },
      required: ['query'],
    },
  },
  {
    name: 'search_uniprot',
    description:
      'Look up a PROTEIN or biologic in UniProt to confirm its identity, function, gene, organism, and amino-acid sequence/length. Use this for entities that have a protein record rather than a small-molecule PubChem CID: growth factors (EGF, bFGF/FGF2, IGF-1), endogenous peptide hormones, antibody *targets* (e.g. myostatin/GDF8, activin A), and gene products. Prefer this over search_pubchem when the subject is a gene/protein/growth-factor/biologic, and prefer it over recalling a sequence, length, or molecular function from memory.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Protein, gene, or biologic name, e.g. "myostatin", "GDF8", "EGF", "IGF-1".',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'reconstitute_vial',
    description:
      'Compute reconstitution dilution for a peptide vial, an IU-standardized biologic, or a pre-filled GLP-1 pen: concentration (mcg/mL, mg/mL, and optional µM molar concentration if molecular weight or a catalog peptide is supplied, or IU/mL for biologics), U-100 syringe units, whole doses, and optional reverse-solve for water volume from target_draw_units. Call this whenever the user gives a vial mass/strength, a dose, and a volume of bacteriostatic water (or a target draw, or a pen fill volume) and wants the draw or concentration. Pass numbers only — do not calculate unit or concentration math yourself.',
    input_schema: {
      type: 'object',
      properties: {
        unit: {
          type: 'string',
          enum: ['mcg', 'iu'],
          description: 'Dose measurement: "mcg" for mg-vial peptides (default, supports molar), "iu" for IU-standardized biologics (HGH, HCG).',
        },
        form: {
          type: 'string',
          enum: ['vial', 'pen'],
          description: 'Container: "vial" for a reconstituted lyophilized vial (default), "pen" for a pre-filled GLP-1 pen already in solution (uses fill_ml, no water added). Pen is mcg only.',
        },
        vial_mg: { type: 'number', description: 'Peptide mass in the vial (or pen strength), in milligrams. Use for unit="mcg".' },
        dose_mcg: { type: 'number', description: 'Target amount per draw, in micrograms. Use for unit="mcg".' },
        vial_iu: { type: 'number', description: 'Biologic content of the vial, in international units. Use for unit="iu".' },
        dose_iu: { type: 'number', description: 'Target amount per draw, in international units. Use for unit="iu".' },
        water_ml: { type: 'number', description: 'Bacteriostatic water added, in milliliters (optional if target_draw_units is given; not used for pens).' },
        fill_ml: { type: 'number', description: 'Pre-filled pen solution volume in milliliters (form="pen" only).' },
        target_draw_units: {
          type: 'number',
          description: 'Optional target U-100 syringe units per draw to reverse-solve the required water_ml (vial form only).',
        },
        peptide: {
          type: 'string',
          description: 'Optional catalog peptide slug or name to resolve verified molecular weight for molar concentration (µM / nmol).',
        },
        molecular_weight_da: {
          type: 'number',
          description: 'Optional explicit molecular weight in Daltons (g/mol) for molar concentration.',
        },
        require_molar: {
          type: 'boolean',
          description: 'Set true when molarity (µM) or nmol is specifically requested, so missing molecular weight is reported cleanly.',
        },
      },
      required: ['dose_mcg'],
    },
  },
  {
    name: 'cost_per_dose',
    description:
      'Deterministic cost-per-dose and doses-per-vial from a vial mass (mg), a dose (mcg), and an optional vial price. Call this whenever the user asks how many doses a vial yields or what each dose costs. Never divide the vial price or dose count yourself.',
    input_schema: {
      type: 'object',
      properties: {
        vial_mg: { type: 'number', description: 'Peptide mass in the vial, in milligrams.' },
        dose_mcg: { type: 'number', description: 'Amount per dose, in micrograms.' },
        vial_cost: { type: 'number', description: 'Optional vial price to divide across the doses.' },
      },
      required: ['vial_mg', 'dose_mcg'],
    },
  },
  {
    name: 'screen_blend',
    description:
      'Deterministic post-reconstitution blend compatibility screen and shared-vial draw calculator. Screens 2–10 catalog peptides at a buffer pH (default 5.7) for opposite net charge, isoelectric point proximity, hydrophobicity (GRAVY), free cysteines, copper–thiol oxidation, fibril formation, and labeled syringe incompatibilities. When mass_mg, dose_mcg, and water_ml are provided, also computes the shared-vial draw volume, limiting dose count, and over-delivery percentages. Never compute blend ratios or compatibility yourself — call this tool.',
    input_schema: {
      type: 'object',
      properties: {
        peptides: {
          type: 'array',
          description: 'Peptides in the blend (each with a catalog slug or name, plus optional mass_mg and dose_mcg for shared-vial math).',
          items: {
            type: 'object',
            properties: {
              slug: { type: 'string', description: 'Catalog peptide slug, e.g. "bpc-157" or "ghk-cu".' },
              name: { type: 'string', description: 'Peptide name if slug is not known.' },
              mass_mg: { type: 'number', description: 'Optional vial mass in mg transferred into the shared blend.' },
              dose_mcg: { type: 'number', description: 'Optional intended dose in mcg per draw for this component.' },
            },
          },
        },
        buffer_ph: {
          type: 'number',
          description: 'Optional buffer pH (0–14, defaults to 5.7 for bacteriostatic water).',
        },
        water_ml: {
          type: 'number',
          description: 'Optional total bacteriostatic water volume in mL when computing shared-vial blend draws.',
        },
      },
      required: ['peptides'],
    },
  },
  {
    name: 'peptide_half_life',
    description:
      'Look up the site half-life table for a catalog peptide (or pass an explicit hypothetical half_life_hours) and compute single-compartment pharmacokinetic estimates: time to steady state (97%), clearance time (97%), repeat-dose accumulation ratio, peak-to-trough ratio, and fraction remaining at elapsed_hours. Call this before stating a half-life, dosing interval, accumulation, decay, or time-to-steady-state. Never compute exponential decay or accumulation math yourself.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Catalog peptide name or slug, e.g. "semaglutide".' },
        half_life_hours: {
          type: 'number',
          description: 'Optional explicit hypothetical half-life in hours for single-compartment PK math.',
        },
        interval_hours: {
          type: 'number',
          description: 'Optional repeat-dose interval in hours, to compute accumulation and peak-to-trough ratio.',
        },
        elapsed_hours: {
          type: 'number',
          description: 'Optional hours elapsed since a single dose, to compute fraction and percent remaining.',
        },
      },
    },
  },
  {
    name: 'rank_vendors',
    description:
      'Rank directory vendors for a catalog peptide by the site trust score (COA, third-party testing, reship, refund). Call this when the user asks where to source a compound or which vendor ranks higher. Quote only vendors and scores this tool returns. Explain that scores describe published documentation and cannot establish product quality. An empty list means the site names no supplier for that compound.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Catalog peptide name.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'grade_coa',
    description:
      'Grade a pasted certificate of analysis against the site transparency checklist and cross-check claimed chemistry with the catalog. Call this when the user pastes COA text and asks if it is complete, what is missing, or whether the mass matches.',
    input_schema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The certificate text the user pasted.' },
      },
      required: ['text'],
    },
  },
]

const TOOL_TIMEOUT_MS = 8000
const MAX_TOOL_RESULT_CHARS = 6000
/** Largest upstream body a lookup will read. Five full ClinicalTrials.gov
 *  studies run ~250 KB; anything past 2 MB is not a normal answer. */
export const MAX_UPSTREAM_BYTES = 2 * 1024 * 1024

function truncate(s: string, max = MAX_TOOL_RESULT_CHARS): string {
  return s.length > max ? s.slice(0, max) + '\n…[truncated]' : s
}

const TRANSIENT_STATUS = new Set([500, 502, 503, 504])
const HOUR_SECONDS = 3600

function cacheKey(url: string): string {
  return createHash('sha256').update(url).digest('hex')
}

function retryDelay(res: Response): number {
  const header = res.headers.get('retry-after')
  if (!header) return 250
  const seconds = Number(header)
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now()
  return Number.isFinite(ms) ? Math.max(0, ms) : 250
}

async function loadJson(url: string): Promise<unknown> {
  const deadline = AbortSignal.timeout(TOOL_TIMEOUT_MS)
  for (const attempt of [0, 1]) {
    const signal = AbortSignal.any([deadline, AbortSignal.timeout(3500)])
    let res: Response
    try {
      res = await fetch(url, { signal, headers: { Accept: 'application/json' }, cache: 'no-store' })
      if (res.ok) return await readJsonCapped(res, MAX_UPSTREAM_BYTES)
    } catch (error) {
      if (attempt || deadline.aborted || error instanceof SyntaxError || error instanceof JsonTooLarge) throw error
      await delay(250, undefined, { signal: deadline })
      continue
    }

    void res.body?.cancel().catch(() => {})
    const wait = retryDelay(res)
    if (attempt || !TRANSIENT_STATUS.has(res.status) || wait > 1000) throw new Error(`HTTP ${res.status}`)
    await delay(wait, undefined, { signal: deadline })
  }
  throw new Error('Upstream lookup failed')
}

function fetchJson(url: string, ttlSeconds: number): Promise<unknown> {
  return cachedLookup(cacheKey(url), ttlSeconds, () => loadJson(url))
}

function fetchPubchemJson(url: string): Promise<unknown> {
  return cachedLookup(cacheKey(url), 24 * HOUR_SECONDS, async () => {
    const signal = AbortSignal.timeout(TOOL_TIMEOUT_MS)
    // Stop waiting at the deadline even when the shared PubChem queue is busy.
    const response = await new Promise<Response | null>((resolve, reject) => {
      const abort = () => reject(signal.reason)
      signal.addEventListener('abort', abort, { once: true })
      pubchemFetch(url, { timeoutMs: 3500, signal }).then(resolve, reject).finally(() => {
        signal.removeEventListener('abort', abort)
      })
    })
    if (!response?.ok) {
      void response?.body?.cancel().catch(() => {})
      throw new Error(`HTTP ${response?.status ?? 'throttled'}`)
    }
    return await readJsonCapped(response, MAX_UPSTREAM_BYTES)
  })
}

// Narrow helper: read a nested path defensively from an unknown JSON value.
function pick(obj: unknown, ...keys: (string | number)[]): unknown {
  let cur: unknown = obj
  for (const k of keys) {
    if (cur == null || typeof cur !== 'object') return undefined
    cur = (cur as Record<string | number, unknown>)[k]
  }
  return cur
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
}

async function searchPubchem(name: string): Promise<string> {
  const enc = encodeURIComponent(name)
  // Two calls per lookup — this pair is why pacing had to move to the request
  // level: they fire back-to-back, so a per-peptide sleep never saw them.
  const cidData = await fetchPubchemJson(
    `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${enc}/cids/JSON`,
  )
  const rawCid = pick(cidData, 'IdentifierList', 'CID', 0)
  const cid = Number.isSafeInteger(rawCid) && (rawCid as number) > 0 ? (rawCid as number) : null
  if (cid == null) return `No PubChem compound found for "${name}".`
  const props = await fetchPubchemJson(
    `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/property/MolecularFormula,MolecularWeight,IUPACName,CanonicalSMILES/JSON`,
  )
  const p = pick(props, 'PropertyTable', 'Properties', 0) as Record<string, unknown> | undefined
  return JSON.stringify({
    source: 'PubChem',
    cid,
    molecularFormula: text(p?.MolecularFormula),
    // PubChem sends the weight as a decimal string.
    molecularWeight: typeof p?.MolecularWeight === 'number' ? String(p.MolecularWeight) : text(p?.MolecularWeight),
    iupacName: text(p?.IUPACName),
    smiles: text(p?.CanonicalSMILES),
    recordType: 'database record',
    url: recordUrl('cid', cid),
  })
}

// Retain whole records inside the model budget. A partial final object would
// prevent sanitization and break the association between passage and ID.
function lookupJson(data: Record<string, unknown>, key: 'articles' | 'studies', agent: boolean) {
  const rows = data[key] as unknown[]
  if (agent) {
    while (rows.length && JSON.stringify(data).length > MAX_TOOL_RESULT_CHARS) {
      rows.pop()
      data.count = rows.length
    }
  }
  return JSON.stringify(data)
}

async function searchTrials(query: string, agent: boolean): Promise<string> {
  const enc = encodeURIComponent(query)
  const data = await fetchJson(
    `https://clinicaltrials.gov/api/v2/studies?query.term=${enc}&pageSize=5`,
    HOUR_SECONDS,
  )
  const raw = pick(data, 'studies')
  const date = (s: unknown, field: string) => {
    const value = pick(s, 'protocolSection', 'statusModule', field, 'date')
    return typeof value === 'string' ? value : null
  }
  const studies = Array.isArray(raw)
    ? raw.map((s) => {
        const id = pick(s, 'protocolSection', 'identificationModule', 'nctId')
        const nctId = typeof id === 'string' ? id : null
        return {
          nctId,
          ...(agent && { passage: selectPassage([{ label: '', text: text(pick(s, 'protocolSection', 'descriptionModule', 'briefSummary')) ?? '' }]) }),
          title: text(pick(s, 'protocolSection', 'identificationModule', 'briefTitle')),
          // INTERVENTIONAL, OBSERVATIONAL or EXPANDED_ACCESS, as registered.
          studyType: text(pick(s, 'protocolSection', 'designModule', 'studyType')),
          status: text(pick(s, 'protocolSection', 'statusModule', 'overallStatus')),
          phases: stringList(pick(s, 'protocolSection', 'designModule', 'phases')),
          conditions: stringList(pick(s, 'protocolSection', 'conditionsModule', 'conditions')).slice(0, 5),
          // Study dates come from the sponsor's registration and may be
          // estimates; lastUpdated is when the record itself last changed.
          startDate: date(s, 'startDateStruct'),
          primaryCompletionDate: date(s, 'primaryCompletionDateStruct'),
          lastUpdated: date(s, 'lastUpdatePostDateStruct'),
          hasResults: typeof pick(s, 'hasResults') === 'boolean' ? pick(s, 'hasResults') : null,
          // Canonical link, for parity with the PubChem/PubMed tools — gives the
          // model a verifiable URL to cite so it surfaces the NCT id, not just a title.
          url: recordUrl('nct', nctId),
        }
      })
    : []
  if (studies.length === 0) return `No ClinicalTrials.gov studies found for "${query}".`
  return lookupJson({
    source: 'ClinicalTrials.gov',
    recordType: 'registry record',
    note: 'Registry entries describe planned or reported designs, not peer-reviewed findings. A registered trial is not evidence that a compound works.',
    count: studies.length,
    studies,
  }, 'studies', agent)
}

// Only the chat agent needs a passage. Batch the PMIDs in one bounded NCBI
// lookup and cache the parsed fields, never the question or full XML.
async function abstractRecords(ids: string[], signal?: AbortSignal) {
  const url = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id=' + ids.join(',')
  try {
    const rows = await cachedLookup(cacheKey(url), 6 * HOUR_SECONDS, async () => {
      const timeout = AbortSignal.timeout(3000)
      const response = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout, cache: 'no-store' })
      if (!response.ok) {
        await response.body?.cancel()
        throw new Error('Abstract lookup failed')
      }
      return parsePubmedXml(await readTextCapped(response, MAX_UPSTREAM_BYTES), ids)
    }) as ReturnType<typeof parsePubmedXml>
    return new Map(rows.map(row => [row.id, row]))
  } catch {
    // Metadata and primary links stay usable during an abstract outage.
    return new Map<string, ReturnType<typeof parsePubmedXml>[number]>()
  }
}

async function searchPubmed(query: string, agent: boolean, signal?: AbortSignal): Promise<string> {
  const enc = encodeURIComponent(query)
  const search = await fetchJson(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${enc}&retmax=5&retmode=json`,
    6 * HOUR_SECONDS,
  )
  const idsRaw = pick(search, 'esearchresult', 'idlist')
  const ids = stringList(idsRaw).filter((id) => IDENTIFIER_PATTERNS.pmid.test(id)).slice(0, 5)
  if (ids.length === 0) return `No PubMed results for "${query}".`
  const sum = await fetchJson(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`,
    6 * HOUR_SECONDS,
  )
  const abstracts = agent ? await abstractRecords(ids, signal) : undefined
  const articles = ids.map((id) => {
    const r = pick(sum, 'result', id) as Record<string, unknown> | undefined
    const authors = pick(r, 'authors')
    const types = meaningfulPublicationTypes(stringList(r?.pubtype))
    const paper = abstracts?.get(id)
    const sections = paper?.sections ?? []
    const methods = sections.filter(s => s.label === 'METHODS' || !s.label || s.label === 'UNASSIGNED')
      .map(s => s.text).join(' ').slice(0, 12000)
    const retracted = types.includes('Retracted Publication') || paper?.retracted
    const review = publicationGroup(types) === 'Reviews' || evidenceRole(types) === 'commentary'
    return {
      pmid: id,
      ...(agent && !retracted && {
        passage: selectPassage(sections, query),
        models: review ? [] : evidenceModels(id, paper?.mesh, methods),
      }),
      title: text(r?.title),
      source: text(r?.source),
      // Journal publication date, not the date the study ran.
      pubdate: text(r?.pubdate),
      publicationTypes: types,
      publicationLabel: publicationLabel(types),
      publicationGroup: publicationGroup(types),
      evidenceRole: evidenceRole(types),
      ...(retracted ? { retracted: true } : {}),
      authors: stringList(Array.isArray(authors) ? authors.map((a) => pick(a, 'name')) : []).slice(0, 4),
      url: recordUrl('pmid', id),
    }
  })
  return lookupJson({
    source: 'PubMed',
    note: 'Publication types are NLM indexing of the article, not of the population studied: check the abstract for whether a study used people, animals or cells.',
    count: articles.length,
    articles,
  }, 'articles', agent)
}

// UniProt grounding for proteins/biologics — the identity layer PubChem can't
// provide (growth factors, antibody targets, endogenous peptides). Restricted to
// reviewed (Swiss-Prot) entries to avoid unreviewed TrEMBL noise.
async function searchUniprot(query: string): Promise<string> {
  const enc = encodeURIComponent(`${query} AND reviewed:true`)
  const data = await fetchJson(
    `https://rest.uniprot.org/uniprotkb/search?query=${enc}&format=json&size=3&fields=accession,id,protein_name,gene_primary,organism_name,length,cc_function,sequence`,
    24 * HOUR_SECONDS,
  )
  const results = pick(data, 'results')
  const entries = Array.isArray(results)
    ? results.slice(0, 3).map((r) => {
        const acc = text(pick(r, 'primaryAccession'))
        let functionText: string | null = null
        const comments = pick(r, 'comments')
        if (Array.isArray(comments)) {
          const fn = comments.find((c) => pick(c, 'commentType') === 'FUNCTION')
          const t = pick(fn, 'texts', 0, 'value')
          if (typeof t === 'string') functionText = t.slice(0, 400)
        }
        const seq = pick(r, 'sequence', 'value')
        const length = pick(r, 'sequence', 'length')
        return {
          accession: acc,
          name:
            text(pick(r, 'proteinDescription', 'recommendedName', 'fullName', 'value')) ??
            text(pick(r, 'uniProtkbId')),
          gene: text(pick(r, 'genes', 0, 'geneName', 'value')),
          organism: text(pick(r, 'organism', 'scientificName')),
          length: typeof length === 'number' ? length : null,
          function: functionText,
          sequence: typeof seq === 'string' ? (seq.length > 120 ? seq.slice(0, 120) + '…' : seq) : null,
          url: recordUrl('uniprot', acc),
        }
      })
    : []
  if (entries.length === 0) return `No reviewed UniProt entry found for "${query}".`
  return JSON.stringify({ source: 'UniProt', recordType: 'database record', count: entries.length, entries })
}

function lookupTerm(value: unknown, maxLength: number): string {
  if (typeof value !== 'string' || value.length > maxLength || !value.trim()) {
    throw new Error(`Expected a non-empty search string of at most ${maxLength} characters`)
  }
  return value.trim()
}

/**
 * `maxChars` caps the result text. The default keeps model context small for
 * the research agent; MCP callers raise it for calculators, whose JSON must
 * arrive whole to parse.
 */
export async function executeAgentTool(
  name: string,
  input: Record<string, unknown>,
  { maxChars = MAX_TOOL_RESULT_CHARS, agent = false, signal }: { maxChars?: number; agent?: boolean; signal?: AbortSignal } = {},
): Promise<{ content: string; isError: boolean }> {
  try {
    let out: string
    switch (name) {
      case 'search_pubchem':
        out = await searchPubchem(lookupTerm(input.name, 200))
        break
      case 'search_clinical_trials':
        out = await searchTrials(lookupTerm(input.query, 300), agent)
        break
      case 'search_pubmed':
        out = await searchPubmed(lookupTerm(input.query, 300), agent, signal)
        break
      case 'search_uniprot':
        out = await searchUniprot(lookupTerm(input.query, 300))
        break
      case 'reconstitute_vial':
        out = computeReconstitution(input)
        break
      case 'cost_per_dose':
        out = computeCostPerDose(input)
        break
      case 'screen_blend':
        out = computeBlend(input)
        break
      case 'peptide_half_life':
        out = computePharmacokinetics(input)
        break
      case 'rank_vendors':
        out = computeVendorRank(input)
        break
      case 'grade_coa':
        out = computeCoaGrade(input)
        break
      default:
        return { content: `Unknown tool: ${name}`, isError: true }
    }
    return { content: truncate(out, maxChars), isError: false }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'tool execution failed'
    return { content: `Tool "${name}" failed: ${msg}`, isError: true }
  }
}
