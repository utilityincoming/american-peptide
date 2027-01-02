// The shared presenter: CompoundRecord → CompoundView, a pure function. The
// HTML spec grid (CompoundDossier), the .md twin (compoundMarkdown) and the
// MolecularEntity JSON-LD (compoundEntityInput) are all built from the view,
// so the three cannot disagree on a value. compound-parity.test.ts holds them
// byte-identical across every slug.
//
// Rules carried here:
//   - Unavailable fields use UNAVAILABLE_TEXT (or the known chain count for
//     insulin), give the reason in a footnote and stay out of JSON-LD.
//   - A conflict between sources is shown as a footnote, never resolved here.
//   - Trial data is a dated registry snapshot; the NCT entry is the authority.
//   - Literature sits at compound level, unbadged: no PMID is attached to a
//     claim (or given a validation tier) until its abstract has been read.

import { API_SITE, API_LICENSE, API_ATTRIBUTION } from './catalog-api'
import { publicationLabel } from './literature-review'
import { incretinFor } from './incretins'
import { STATUS_STYLES } from './regulatory-503a'
import { formatResidue, isUnavailable, type CompoundRecord, type FieldKey } from './compound-record'

export const UNAVAILABLE_TEXT = 'Not publicly disclosed'
export const TRIAL_COUNT_LABEL = 'Trials listed'
export const NO_TRIALS_TEXT = 'No registered trials found'
export const COMMERCIAL_STATUS =
  'Reference only — AmericanPeptide.com does not sell peptides. Some outbound vendor links are affiliate links; ranking ignores commission.'
export const LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/'
export const TRIAL_SNAPSHOT_NOTE =
  'ClinicalTrials.gov changes daily. This is a dated snapshot; each NCT entry links to the registry, which is the authority.'

export interface SourceRef {
  label: string
  href?: string
}

export interface SpecRow {
  key: FieldKey | 'nTerm' | 'cTerm' | 'residueMods' | `identifier:${string}`
  label: string
  /** Exactly what every surface prints for this field. */
  display: string
  /** The raw value as the record stores it (stringified); absent when unavailable. */
  value?: string
  unavailable: boolean
  mono: boolean
  href?: string
  source?: SourceRef
  footnote?: number
}

export interface TrialItem {
  nctId: string
  href: string
  title: string
  phases: string
  status: string
  conditions: string
  detail?: string
}

export interface TrialGroup {
  phase: string
  label: string
  trials: TrialItem[]
}

export interface CompoundView {
  slug: string
  name: string
  canonicalUrl: string
  markdownUrl: string
  lastVerified: string
  spec: SpecRow[]
  footnotes: { n: number; text: string }[]
  trials: {
    query: string
    retrieved: string
    matched: number
    listed: number
    /** Highest phase among listed trials, or null when there are none. */
    stage: string | null
    groups: TrialGroup[]
  }
  literature: {
    selected: boolean
    query: string
    retrieved: string
    total: number
    items: { label: string | null; pmid: string; href: string; title: string; journal: string; year: string }[]
  }
}

// ── Sources ─────────────────────────────────────────────────────────────────

export function resolveSource(source: string): SourceRef {
  let m: RegExpMatchArray | null
  if ((m = source.match(/^pubchem:(\d+)(#xrefs-RN)?$/)))
    return {
      label: `PubChem CID ${m[1]}${m[2] ? ' (registry cross-references)' : ''}`,
      href: `https://pubchem.ncbi.nlm.nih.gov/compound/${m[1]}`,
    }
  if ((m = source.match(/^dailymed:([0-9a-f-]+)$/)))
    return { label: 'FDA label (DailyMed)', href: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${m[1]}` }
  if ((m = source.match(/^uniprot:([A-Z0-9]+)$/)))
    return { label: `UniProt ${m[1]}`, href: `https://www.uniprot.org/uniprotkb/${m[1]}` }
  if ((m = source.match(/^computed:(.+)$/)))
    return { label: `Computed: ${m[1].replace(/\bpubchem:(\d+)/g, 'PubChem CID $1')}` }
  if (source.startsWith('repo:')) return { label: 'AmericanPeptide catalog (no primary source on file)' }
  if (source.startsWith('https://www.mcdermottlaw.com/')) return { label: 'Final HHS policy (McDermott analysis)', href: source }
  if (source.startsWith('https://www.federalregister.gov/documents/2026/12/15/2026-25439/')) return { label: 'FDA proposed rule (Federal Register)', href: source }
  if (source.startsWith('https://api.fda.gov/drug/shortages')) return { label: 'FDA drug shortages', href: source }
  if (source.startsWith('https://api.fda.gov/drug/drugsfda')) return { label: 'Drugs@FDA (openFDA)', href: source }
  if (source.startsWith('https://cdn.who.int/') && source.includes('/rl95.pdf')) return { label: 'WHO Recommended INN List 95, p. 71', href: source }
  if (source.startsWith('https://cdn.who.int/') && source.includes('/pl133.pdf')) return { label: 'WHO Proposed INN List 133, p. 515', href: source }
  if (source.startsWith('https://cdn.who.int/')) return { label: 'WHO Proposed INN List 128, p. 1051', href: source }
  if ((m = source.match(/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)\/$/))) return { label: `PMID ${m[1]}`, href: source }
  if ((m = source.match(/^https:\/\/pmc\.ncbi\.nlm\.nih\.gov\/articles\/(PMC\d+)\/$/))) return { label: m[1], href: source }
  if ((m = source.match(/^https:\/\/pubchem\.ncbi\.nlm\.nih\.gov\/substance\/(\d+)$/))) return { label: `PubChem SID ${m[1]}`, href: source }
  if (source.startsWith('https://gsrs.ncats.nih.gov/')) return { label: 'FDA substance registry (GSRS)', href: source }
  if (source.startsWith('https://')) {
    const host = new URL(source).hostname.replace(/^www\./, '')
    return { label: host === 'fda.gov' ? 'FDA' : host, href: source }
  }
  return { label: source }
}

// ── Formatting ──────────────────────────────────────────────────────────────

const PHASE_ORDER = ['PHASE4', 'PHASE3', 'PHASE2', 'PHASE1', 'EARLY_PHASE1', 'NA'] as const
const PHASE_LABEL: Record<string, string> = {
  PHASE4: 'Phase 4',
  PHASE3: 'Phase 3',
  PHASE2: 'Phase 2',
  PHASE1: 'Phase 1',
  EARLY_PHASE1: 'Early Phase 1',
  NA: 'Phase not applicable',
}
const phaseRank = (p: string) => {
  const i = PHASE_ORDER.indexOf(p as (typeof PHASE_ORDER)[number])
  return i === -1 ? PHASE_ORDER.length : i
}
const topPhase = (phases: readonly string[]) => [...phases].sort((a, b) => phaseRank(a) - phaseRank(b))[0]
const statusLabel = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ')

const APPROVAL_LABEL = {
  'fda-approved': 'FDA-approved',
  'approved-discontinued': 'FDA-approved, since discontinued',
  'not-approved': 'Not FDA-approved',
} as const

// ── The presenter ───────────────────────────────────────────────────────────

export function presentCompound(record: CompoundRecord): CompoundView {
  const canonicalUrl = `${API_SITE}/catalog/${record.slug}`
  const footnotes: { n: number; text: string }[] = []
  const note = (text: string) => {
    footnotes.push({ n: footnotes.length + 1, text })
    return footnotes.length
  }
  const spec: SpecRow[] = []

  type Field = NonNullable<CompoundRecord[FieldKey]>
  const row = (key: FieldKey, label: string, field: Field, display: (f: never) => string, opts: { mono?: boolean; href?: (f: never) => string | undefined; value?: (f: never) => string } = {}) => {
    if (isUnavailable(field)) {
      // A deposited substance with no compound page is a gap at PubChem, not a secret.
      const pending = key === 'pubchemCid' && record.identifiers?.some(item => item.label === 'PubChem substance')
      const display = pending ? 'None (CID pending)' : UNAVAILABLE_TEXT
      spec.push({ key, label, display, unavailable: true, mono: false, footnote: note(field.note ? `${field.reason} ${field.note}` : field.reason) })
      return
    }
    const f = field as never
    const src = field as { source: string; note?: string; corroboratedBy?: string; conflict?: { value: string; source: string; note?: string } }
    const parts: string[] = []
    if (key === 'compoundingStatus' && 'detail' in field) parts.push(field.detail + ' Reviewed ' + field.asOf + '.')
    if (src.note) parts.push(src.note)
    if (src.corroboratedBy) parts.push(`Corroborated by ${resolveSource(src.corroboratedBy).label}.`)
    if (src.conflict)
      parts.push(`Conflict under review: ${resolveSource(src.conflict.source).label} gives ${src.conflict.value}.${src.conflict.note ? ` ${src.conflict.note}` : ''}`)
    spec.push({
      key,
      label,
      display: display(f),
      value: opts.value ? opts.value(f) : String((field as { value: unknown }).value),
      unavailable: false,
      mono: opts.mono ?? false,
      href: opts.href?.(f),
      source: resolveSource(src.source),
      ...(parts.length ? { footnote: note(parts.join(' ')) } : {}),
    })
  }

  row('molecularFormula', 'Molecular formula', record.molecularFormula, (f: { value: string }) => f.value, { mono: true })
  row('molecularWeight', 'Molecular weight', record.molecularWeight, (f: { value: number; unit: string }) => `${f.value} ${f.unit}`)
  row('cas', 'CAS number', record.cas, (f: { value: string }) => f.value, { mono: true })
  row('pubchemCid', 'PubChem CID', record.pubchemCid, (f: { value: number }) => String(f.value), {
    mono: true,
    href: (f: { value: number }) => `https://pubchem.ncbi.nlm.nih.gov/compound/${f.value}`,
  })
  if (record.uniprotId)
    row('uniprotId', 'UniProt', record.uniprotId, (f: { value: string }) => f.value, {
      mono: true,
      href: (f: { value: string }) => `https://www.uniprot.org/uniprotkb/${f.value}`,
    })
  if (record.slug === 'insulin' && isUnavailable(record.sequence)) {
    spec.push({ key: 'sequence', label: 'Sequence', display: 'Two chains (A and B)', unavailable: true, mono: false, footnote: note(record.sequence.reason) })
  } else {
    row('sequence', 'Sequence', record.sequence, (f: { value: string }) => f.value, { mono: true })
  }
  if (!isUnavailable(record.sequence) && record.sequence.modifications) {
    const m = record.sequence.modifications
    spec.push({ key: 'nTerm', label: 'N-terminus', display: m.nTerm, value: m.nTerm, unavailable: false, mono: false })
    spec.push({ key: 'cTerm', label: 'C-terminus', display: m.cTerm, value: m.cTerm, unavailable: false, mono: false })
    if (m.residues?.length) {
      const d = m.residues.map(formatResidue).join('; ')
      spec.push({ key: 'residueMods', label: 'Modifications', display: d, value: d, unavailable: false, mono: false })
    }
    if (record.sequence.notation) {
      const last = spec[spec.findIndex((r) => r.key === 'sequence')]
      const text = `Notation: ${record.sequence.notation}`
      if (last.footnote) footnotes[last.footnote - 1].text = `${text} ${footnotes[last.footnote - 1].text}`
      else last.footnote = note(text)
    }
  } else if (!isUnavailable(record.sequence)) {
    // Residues are on file but no source has stated the terminal state: say so, don't guess.
    const n = note('Terminal state not verified against a primary source.')
    spec.push({ key: 'nTerm', label: 'N-terminus', display: UNAVAILABLE_TEXT, unavailable: true, mono: false, footnote: n })
    spec.push({ key: 'cTerm', label: 'C-terminus', display: UNAVAILABLE_TEXT, unavailable: true, mono: false, footnote: n })
  }
  row('approvalStatus', 'FDA approval', record.approvalStatus, (f: { value: keyof typeof APPROVAL_LABEL; applications?: string[] }) =>
    f.applications?.length ? `${APPROVAL_LABEL[f.value]} (${f.applications.join(', ')})` : APPROVAL_LABEL[f.value],
  )
  const compoundingLabel = ['ghrp-2', 'ghrp-6'].includes(record.slug) ? '503B compounding'
    : record.slug === 'mk-677' ? '503A and 503B compounding'
    : '503A compounding'
  row('compoundingStatus', compoundingLabel, record.compoundingStatus, (f: { value: keyof typeof STATUS_STYLES }) => STATUS_STYLES[f.value].label, {
    href: () => incretinFor(record.slug) ? '/glp-1#compounding-503a' : undefined,
  })

  for (const item of record.identifiers ?? []) {
    spec.push({
      key: `identifier:${item.label}`,
      label: item.label,
      display: item.value,
      value: item.value,
      unavailable: false,
      mono: false,
      source: resolveSource(item.source),
      ...(item.note ? { footnote: note(item.note) } : {}),
    })
  }

  const items = record.trials.items
  const groups = new Map<string, TrialItem[]>()
  for (const t of items) {
    const key = topPhase(t.phases)
    const list = groups.get(key) ?? []
    list.push({
      nctId: t.nctId,
      href: `https://clinicaltrials.gov/study/${t.nctId}`,
      title: t.title,
      phases: t.phases.map((p) => PHASE_LABEL[p] ?? p).join(' / '),
      status: statusLabel(t.status),
      conditions: t.conditions.join(', '),
      ...(t.detail ? { detail: t.detail } : {}),
    })
    groups.set(key, list)
  }
  const ordered = [...groups.keys()].sort((a, b) => phaseRank(a) - phaseRank(b))
  const trials: CompoundView['trials'] = {
    query: record.trials.query,
    retrieved: record.trials.retrieved,
    matched: record.trials.matched,
    listed: ordered.reduce((total, phase) => total + groups.get(phase)!.length, 0),
    stage: ordered.length ? (PHASE_LABEL[ordered[0]] ?? ordered[0]) : null,
    groups: ordered.map((phase) => ({ phase, label: PHASE_LABEL[phase] ?? phase, trials: groups.get(phase)! })),
  }

  const literature: CompoundView['literature'] = {
    selected: record.pmids.query.includes('/esummary.fcgi?'),
    query: record.pmids.query,
    retrieved: record.pmids.retrieved,
    total: record.pmids.total,
    items: record.pmids.items.map((a) => ({
      label: publicationLabel(a),
      pmid: a.pmid,
      href: `https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/`,
      title: a.title,
      journal: a.journal,
      year: a.year,
    })),
  }

  return {
    slug: record.slug,
    name: record.name,
    canonicalUrl,
    markdownUrl: `${canonicalUrl}.md`,
    lastVerified: record.lastVerified,
    spec,
    footnotes,
    trials,
    literature,
  }
}

// ── JSON-LD input ───────────────────────────────────────────────────────────

/**
 * Identifier fields for molecularEntityJsonLd / datasetJsonLd, taken from the
 * view so the structured data matches the visible grid. Unavailable fields are
 * absent, never empty. Editorial text (description, aliases) is merged by the
 * caller.
 */
export function compoundEntityInput(view: CompoundView) {
  const get = (k: FieldKey) => view.spec.find((r) => r.key === k && !r.unavailable)?.value
  const mw = get('molecularWeight')
  const cid = get('pubchemCid')
  const uniprot = get('uniprotId')
  return {
    slug: view.slug,
    name: view.name,
    ...(get('molecularFormula') ? { molecularFormula: get('molecularFormula') } : {}),
    ...(mw ? { molecularWeight: Number(mw) } : {}),
    ...(get('cas') ? { cas: get('cas') } : {}),
    ...(cid ? { pubchemCid: Number(cid) } : {}),
    ...(uniprot ? { uniprotId: uniprot } : {}),
  }
}

// ── Markdown ────────────────────────────────────────────────────────────────

// Backslashes first, so an escaped pipe can't be un-escaped by data ending in '\'.
const cell = (s: string) => s.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ')

/** Header lines for the top of a compound's .md document. */
export function compoundMarkdownHeader(view: CompoundView): string[] {
  return [
    `Canonical: ${view.canonicalUrl}`,
    `License: ${API_LICENSE} (${LICENSE_URL}). Attribution: ${API_ATTRIBUTION}.`,
    `Commercial Status: ${COMMERCIAL_STATUS}`,
    `Last verified: ${view.lastVerified}`,
  ]
}

/** The identifiers, sequence, trials and literature as markdown. Golden-filed in __golden__/. */
export function compoundMarkdown(view: CompoundView): string {
  const lines: string[] = []
  const fn = (r: { footnote?: number }) => (r.footnote ? ` [^${r.footnote}]` : '')

  lines.push('## Identifiers & specification', '', '| Field | Value | Source |', '| --- | --- | --- |')
  for (const r of view.spec) {
    const value = r.href ? `[${cell(r.display)}](${r.href})` : cell(r.display)
    const src = r.source ? (r.source.href ? `[${cell(r.source.label)}](${r.source.href})` : cell(r.source.label)) : ''
    lines.push(`| ${r.label} | ${value}${fn(r)} | ${src} |`)
  }
  lines.push('')

  const seq = view.spec.find((r) => r.key === 'sequence')
  if (seq && !seq.unavailable) lines.push('## Sequence', '', '```text', seq.display, '```', '')

  if (view.trials) {
    const t = view.trials
    lines.push('## Clinical trials', '')
    lines.push(`Trial stage: ${t.stage ?? NO_TRIALS_TEXT}`, '')
    lines.push(
      `${TRIAL_SNAPSHOT_NOTE} Retrieved ${t.retrieved}; ${t.matched} matching ${t.matched === 1 ? 'study' : 'studies'}, ${t.listed} listed. Query: ${t.query}`,
      '',
    )
    if (!t.groups.length) lines.push(`${NO_TRIALS_TEXT}.`, '')
    for (const g of t.groups) {
      lines.push(`### ${g.label}`, '')
      for (const tr of g.trials) {
        const meta = [tr.detail, tr.phases, tr.status, tr.conditions].filter(Boolean).join(' · ')
        lines.push(`- [${tr.nctId}](${tr.href}) — ${tr.title} (${meta})`)
      }
      lines.push('')
    }
  }

  if (view.literature) {
    const l = view.literature
    lines.push('## Literature (PubMed)', '')
    lines.push(
      `Retrieved ${l.retrieved}; ${l.items.length} of ${l.total} results, ${l.selected ? 'selected records' : 'Best Match order'}. Not yet attached to specific claims. Query: ${l.query}`,
      '',
    )
    for (const a of l.items) lines.push(`- PMID [${a.pmid}](${a.href}) — ${a.label ? a.label + ' · ' : ''}${a.title} (${a.journal}, ${a.year})`)
    lines.push('')
  }

  if (view.footnotes.length) {
    for (const f of view.footnotes) lines.push(`[^${f.n}]: ${f.text}`)
    lines.push('')
  }
  return lines.join('\n')
}
