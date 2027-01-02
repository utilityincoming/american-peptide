// Canonical compound record: the schema for data/compounds/{slug}.json.
//
// Every field carries its provenance. A field is either
//   Sourced     { value, source, note?, corroboratedBy?, conflict? }
//   Unavailable { unavailable: true, reason, note? }
// and nothing in between: missing data is never invented. An Unavailable field
// renders as "Not publicly disclosed" with its reason as a footnote, is omitted
// from JSON-LD, and has no `asOf`, so the freshness gate never fires on it.
//
// `source` is a URL or a short scheme the presenter resolves to one:
//   pubchem:<CID>[#xrefs-RN]  dailymed:<setid>  uniprot:<accession>
//   computed:<method>(...)    repo:<path>
// or an https URL (openFDA, FDA GSRS and fda.gov get readable labels).
// A `conflict` records a competing value from another source. Conflicts are
// flagged for review, never silently resolved by overwriting.
//
// Freshness: status fields carry `asOf` (when the claim was last checked
// against its source) and `reviewBy` (when it must be checked again). The
// window depends on how fast the field moves: see FRESHNESS_WINDOW_DAYS.
//
// Every catalog slug has a record (seeded by scripts/seed-compounds.ts).
// assertCanonical() adds the cross-field rules the schema can't express.

import { z } from 'zod'

const Conflict = z.strictObject({
  value: z.string().min(1),
  source: z.string().min(1),
  note: z.string().min(1).optional(),
})

const provenance = {
  source: z.string().min(1),
  note: z.string().min(1).optional(),
  corroboratedBy: z.string().min(1).optional(),
  conflict: Conflict.optional(),
}

export const Unavailable = z.strictObject({
  unavailable: z.literal(true),
  reason: z.string().min(1),
  note: z.string().min(1).optional(),
})
export type Unavailable = z.infer<typeof Unavailable>

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const sourced = <T extends z.ZodType>(value: T) => z.strictObject({ value, ...provenance })

const Formula = sourced(z.string().regex(/^[A-Za-z0-9+-]+$/))
const Weight = z.strictObject({ value: z.number().positive(), unit: z.literal('g/mol'), ...provenance })
const Cas = sourced(z.string().regex(/^\d{2,7}-\d{2}-\d$/))
const Cid = sourced(z.number().int().positive())

const Acylation = z.strictObject({
  local: z.number().int().positive(),
  reference: z.string().min(1).nullable(),
  acylation: z.string().min(1),
})

export function formatResidue(site: string | z.infer<typeof Acylation>) {
  if (typeof site === 'string') return site
  const reference = site.reference ? ' (' + site.reference + ')' : ''
  return 'Lys' + site.local + reference + ' acylated: ' + site.acylation
}

const Sequence = z.strictObject({
  value: z.string().regex(/^[A-Z]+$/),
  notation: z.string().min(1).optional(),
  modifications: z.strictObject({
    nTerm: z.string().min(1),
    cTerm: z.string().min(1),
    residues: z.array(z.union([z.string().min(1), Acylation])).min(1).optional(),
  }).optional(),
  ...provenance,
})

// 'approved-discontinued': an application was approved, but Drugs@FDA lists
// every product under it as Discontinued. The catalog's fdaApproved flag is
// false for these (nothing approved is on the market).
export const APPROVAL_VALUES = ['fda-approved', 'approved-discontinued', 'not-approved'] as const
const Approval = z.strictObject({
  value: z.enum(APPROVAL_VALUES),
  applications: z.array(z.string().regex(/^A?NDA\d+$|^BLA\d+$/)).min(1).optional(),
  asOf: isoDate.optional(),
  reviewBy: isoDate.optional(),
  ...provenance,
})

export const COMPOUNDING_VALUES = [
  'hhs-policy',
  'outside-policy',
  'route-specific',
  'current-shortage',
  'ineligible',
  'discontinued-product',
  'copy-of-approved',
  'category-2',
  'removed-pending-rulemaking',
  'pcac-recommended',
  'pcac-declined',
  'proposed-exclusion',
  'approved-drug',
  'not-nominated',
] as const
const Compounding = z.strictObject({
  value: z.enum(COMPOUNDING_VALUES),
  detail: z.string().min(1),
  since: isoDate.optional(),
  asOf: isoDate.optional(),
  reviewBy: isoDate.optional(),
  ...provenance,
})

const Trial = z.strictObject({
  nctId: z.string().regex(/^NCT\d{8}$/),
  title: z.string(),
  phases: z.array(z.string().min(1)).min(1),
  status: z.string().min(1),
  conditions: z.array(z.string()),
  /** Optional study name, enrollment and timepoint, from the same registry snapshot. */
  detail: z.string().min(1).optional(),
  retrieved: isoDate,
})

const Article = z.strictObject({
  pmid: z.string().regex(/^\d{1,9}$/),
  title: z.string().min(1),
  year: z.string().regex(/^\d{4}$/),
  journal: z.string().min(1),
  retrieved: isoDate,
})

export const TRIAL_CAP = 25
export const PMID_CAP = 40

export const CompoundRecord = z.strictObject({
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  name: z.string().min(1),
  lastVerified: isoDate,
  molecularFormula: z.union([Formula, Unavailable]),
  molecularWeight: z.union([Weight, Unavailable]),
  cas: z.union([Cas, Unavailable]),
  pubchemCid: z.union([Cid, Unavailable]),
  /** Only for gene-encoded peptides; synthetic analogs have no UniProt entry, so absence is not a gap. */
  uniprotId: sourced(z.string().regex(/^[A-Z0-9]{6,10}$/)).optional(),
  sequence: z.union([Sequence, Unavailable]),
  approvalStatus: z.union([Approval, Unavailable]),
  compoundingStatus: z.union([Compounding, Unavailable]),
  /** Further sourced identifiers and measurements, printed after the fixed rows on every surface. */
  identifiers: z.array(z.strictObject({
    label: z.string().min(1),
    value: z.string().min(1),
    source: z.string().min(1),
    note: z.string().min(1).optional(),
  })).optional(),
  // A snapshot of a live registry: the registry entry stays the authority.
  // An empty `items` is a recorded fact ("no registered trials found").
  trials: z.strictObject({
    query: z.url(),
    retrieved: isoDate,
    matched: z.number().int().nonnegative(),
    selection: z.string().min(1),
    items: z.array(Trial).max(TRIAL_CAP),
  }),
  pmids: z.strictObject({
    query: z.url(),
    retrieved: isoDate,
    total: z.number().int().nonnegative(),
    selection: z.string().min(1),
    items: z.array(Article).max(PMID_CAP),
  }),
})
export type CompoundRecord = z.infer<typeof CompoundRecord>

export type FieldKey =
  | 'molecularFormula'
  | 'molecularWeight'
  | 'cas'
  | 'pubchemCid'
  | 'uniprotId'
  | 'sequence'
  | 'approvalStatus'
  | 'compoundingStatus'

export function isUnavailable(field: unknown): field is Unavailable {
  return typeof field === 'object' && field !== null && (field as Unavailable).unavailable === true
}

// ── Freshness ────────────────────────────────────────────────────────────────

/**
 * Days a dated claim stays fresh. Approval moves slowly; compounding status
 * moves with FDA dockets and advisory meetings. Any other field that carries
 * `asOf` falls back to the default.
 */
export const FRESHNESS_WINDOW_DAYS = {
  approvalStatus: 365,
  compoundingStatus: 60,
  default: 90,
} as const

const DAY_MS = 86_400_000

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

export function windowFor(field: string): number {
  return field in FRESHNESS_WINDOW_DAYS
    ? FRESHNESS_WINDOW_DAYS[field as keyof typeof FRESHNESS_WINDOW_DAYS]
    : FRESHNESS_WINDOW_DAYS.default
}

export interface DatedField {
  /** `${slug}.${field}`, the key used in stale-baseline.json. */
  key: string
  field: string
  asOf: string
  reviewBy: string
}

/** Every field in a record that carries a value and an `asOf`. Unavailable fields have none. */
export function datedFields(record: CompoundRecord): DatedField[] {
  const out: DatedField[] = []
  for (const [field, raw] of Object.entries(record)) {
    if (typeof raw !== 'object' || raw === null || isUnavailable(raw)) continue
    const f = raw as { asOf?: string; reviewBy?: string }
    if (!f.asOf) continue
    out.push({ key: `${record.slug}.${field}`, field, asOf: f.asOf, reviewBy: f.reviewBy ?? addDays(f.asOf, windowFor(field)) })
  }
  return out
}

/** Fields past their review date on `today` (ISO date, UTC). */
export function staleFields(record: CompoundRecord, today: string): DatedField[] {
  return datedFields(record).filter((f) => f.reviewBy < today)
}

/** True when a field's value is still only the legacy catalog's, unconfirmed by a primary source. */
export const isCatalogOnly = (source: string) => source.startsWith('repo:')

/**
 * The cross-field contract for data/compounds/*.json: every dated field is
 * dated with a reviewBy inside its window. Sequence termini are recorded only
 * where a source states them (e.g. a formula match on PubChem); a sequence
 * still sourced only to the legacy catalog (repo:) never carries them, and the
 * presenter shows its termini as not disclosed rather than guessing.
 */
export function assertCanonical(record: CompoundRecord): void {
  const fail = (msg: string) => {
    throw new Error(`data/compounds/${record.slug}.json: ${msg}`)
  }
  for (const field of ['approvalStatus', 'compoundingStatus'] as const) {
    const f = record[field]
    if (isUnavailable(f)) continue
    if (!f.asOf || !f.reviewBy) fail(`${field} needs asOf and reviewBy`)
    else if (f.reviewBy > addDays(f.asOf, windowFor(field)))
      fail(`${field}.reviewBy ${f.reviewBy} is past asOf + ${windowFor(field)} days`)
  }
  const seq = record.sequence
  if (!isUnavailable(seq) && seq.modifications && isCatalogOnly(seq.source))
    fail('termini on a catalog-only sequence were not verified; cite the source that states them')
}
