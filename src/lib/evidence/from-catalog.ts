import { getPeptideBySlug, type Peptide } from '@/lib/peptides'
import { getPk, halfLifeMidpoint } from '@/lib/pharmacokinetics'
import { catalogVerification } from '@/lib/catalog-verification'
import { isUnavailable } from '@/lib/compound-record'
import { getCompoundRecord } from '@/lib/compound-records'
import { molecularFormulaClaim, molecularWeightClaim } from './index'
import {
  SCHEMA_VERSION,
  SCOPE_NOTES,
  computeEvidenceFloor,
  type Claim,
  type EvidenceFloor,
  type Tier,
} from './types'

// Bridge: the peptide catalog → claim tiers (Validation Tier Schema §7).
//
// A monograph carries two distinct categories of claims:
//   1. PRIMARY RESEARCH & IDENTITY CLAIMS:
//        • Identity (`reference`, REF): molecular weight and formula confirmed
//          against PubChem via ./index.ts.
//        • Primary Research Evidence (`clinical` CLIN or `preclinical` PRE):
//          the compound's highest verified empirical research tier (human trial /
//          PK / FDA evidence vs non-human preclinical literature).
//   2. OPTIONAL COMMUNITY / PROTOCOL NOTES (`community`, COMM):
//        • The calculator's reconstitution preset reference amount from lib/reconstitution-presets.ts.
//        • Per §9 an unsourced convention defaults to `community` with its
//          dose_convention / community scope note.
//
// Separating primary load-bearing research claims from optional community preset
// conventions ensures Phase 3 / clinical compounds (e.g., Cagrilintide) surface
// `CLIN` as their primary load-bearing evidence floor alongside `REF` chemistry,
// with the community convention reported separately.

/** Date of the catalog primary-evidence tier curation pass. */
export const CATALOG_RESEARCH_CURATED_AT = '2026-11-23'

export { publishedPresetClaims, provenanceFromReconPresets, reconPresetFor, reconPresetClaims } from './recon-preset-claims'
import { reconPresetFor, publishedPresetClaims } from './recon-preset-claims'

/**
 * Identity claims for a compound with no PubChem CID: the WHO INN formula and
 * the FDA GSRS identifier. They do not stand in for the PubChem cross-check.
 */
function nomenclatureClaims(slug: string): Claim[] {
  const record = getCompoundRecord(slug)
  const unii = record?.identifiers?.find(item => item.label === 'UNII')
  if (!record || !unii || isUnavailable(record.molecularFormula)) return []
  const claim = (field: string, value: string, source_name: string, source_url: string): Claim => ({
    field, value, tier: 'reference', freshness: 'current', estimate_kind: 'identity',
    scope_note: SCOPE_NOTES.reference,
    provenance: {
      source_type: 'registry', source_name, source_url,
      retrieved_at: record.lastVerified, method: 'registry lookup', schema_version: SCHEMA_VERSION,
    },
  })
  return [
    claim('molecular_formula', record.molecularFormula.value, 'WHO INN', record.molecularFormula.source),
    claim('unii', unii.value, 'FDA GSRS', unii.source),
  ]
}

/** Identity claims (molecular weight, formula) for a verified compound. */
export function identityClaims(peptide: Pick<Peptide, 'slug'>): Claim[] {
  const rec = catalogVerification(getPeptideBySlug(peptide.slug))
  const out: Claim[] = []
  const mw = molecularWeightClaim(rec)
  const mf = molecularFormulaClaim(rec)
  if (mw) out.push(mw)
  if (mf) out.push(mf)
  if (!rec) out.push(...nomenclatureClaims(peptide.slug))
  return out
}

const EXPLICIT_PRECLINICAL_RE =
  /\b(no\s+controlled\s+human|no\s+completed\s+human|evidence\s+base\s+is\s+preclinical|essentially\s+all\s+of\s+the\s+evidence\s+is\s+preclinical|preclinical\s+only|almost\s+entirely\s+preclinical|overwhelmingly\s+preclinical|remain[s]?\s+preclinical\s*\/\s*cosmetic)\b/i

export const HUMAN_CLINICAL_SIGNAL_RE =
  /\b(Phase\s*[1234I]{1,3}\b|split-face\s+RCT|randomized\s+controlled\s+trial|REDEFINE|SURMOUNT|TRIUMPH|STEP[-\s]\d|COURAGE|EMBRAZE|NCT\d{8}|approved\s+in\s+(Russia|Japan|China|Europe|many\s+countries|several\s+countries)|used\s+clinically\s+in\s+Russia|early\s+human\s+study|human\s+studies|human\s+PK|historical[ly]?\s+(the\s+first\s+.*)?approved|approved\s+uses\s+\(historical\)|reached\s+late-stage\s+trials|clinical-trial\s+contexts|sarcoidosis-associated\s+small-fiber\s+neuropathy|hypothalamic\s+amenorrhea)\b/i

// Negation-aware matching (#304). A clinical signal counts only when its own
// clause does not negate it: "no randomized controlled trial has been run",
// "human studies have not been published" and "never reached Phase 2" do not
// promote a monograph. The window is the clause around the match (bounded by
// sentence or clause punctuation, at most CLAUSE_WINDOW characters each way),
// so a "no" in an earlier sentence or clause cannot cancel a later finding.
const CLAUSE_WINDOW = 80
// A clause boundary: sentence or clause punctuation followed by space, a comma
// or parenthesis ("in adults without diabetes, Phase 2 reported…"), or a
// contrastive connective that starts a new proposition.
const CLAUSE_BREAK = /[.;!?:,](?=\s|$)|[()]|\s[—–]\s|\b(?:but|however|although|though|whereas|while|yet(?!\s+to))\b/gi
const NEGATION_CUE =
  /\b(?:no|not|never|without|lacks?|lacking|absence\s+of|absent|none|nor|neither|zero|before\s+any|yet\s+to|failed\s+to\s+(?:reach|enter|advance))\b/gi
// Words between a cue and the match that end the negation's scope: "not only",
// "not just", "not beyond", "no longer", "except"; or a verb, which means the
// cue negated something else ("no serious adverse events were seen in the
// Phase 2 trial").
const NEGATION_UNDONE =
  /\b(?:only|just|merely|beyond|past|than|longer|except|but|until|after|were|was|is|are|seen|observed|occurred|reported|noted)\b/i
// A negation that follows the signal inside its clause:
// "human studies have not been conducted", "Phase 1 was never started".
const NEGATION_AFTER =
  /^[^.;!?]{0,40}?\b(?:(?:were|was|have|has|had|is|are|been)\s+(?:not|never)\b(?!\s+(?:only|just))|(?:is|are|remain|remains)\s+(?:lacking|absent|unavailable)\b|never\s+(?:began|begun|started|completed|happened|took\s+place|ran)\b|(?:did|do|does)\s+not\s+(?:exist|take\s+place|happen|start|begin)\b)/i

function clauseBounds(text: string, start: number, end: number): [number, number] {
  const base = Math.max(0, start - CLAUSE_WINDOW)
  let from = base
  let to = Math.min(text.length, end + CLAUSE_WINDOW)
  for (const m of text.slice(base, start).matchAll(CLAUSE_BREAK)) {
    from = base + (m.index ?? 0) + m[0].length
  }
  const after = text.slice(end, to)
  CLAUSE_BREAK.lastIndex = 0
  const brk = CLAUSE_BREAK.exec(after)
  CLAUSE_BREAK.lastIndex = 0
  if (brk) to = end + brk.index
  return [from, to]
}

/** Whether the clause around text[start, end) negates it. */
export function isNegatedAt(text: string, start: number, end: number): boolean {
  const [from, to] = clauseBounds(text, start, end)
  const before = text.slice(from, start)
  const cues = [...before.matchAll(NEGATION_CUE)]
  const last = cues.at(-1)
  if (last && !NEGATION_UNDONE.test(before.slice((last.index ?? 0) + last[0].length))) return true
  return NEGATION_AFTER.test(text.slice(end, to))
}

export interface ClinicalSignal {
  match: string
  index: number
  negated: boolean
}

/** Every human-clinical signal in a text, each marked negated or not. */
export function clinicalSignals(text: string): ClinicalSignal[] {
  const re = new RegExp(HUMAN_CLINICAL_SIGNAL_RE.source, 'gi')
  return [...text.matchAll(re)].map((m) => {
    const index = m.index ?? 0
    return { match: m[0], index, negated: isNegatedAt(text, index, index + m[0].length) }
  })
}

/** True when the text carries at least one unnegated human-clinical signal. */
export function hasClinicalSignal(text: string): boolean {
  return clinicalSignals(text).some((s) => !s.negated)
}

const PK_HUMAN_SOURCE_RE = /\b(?:FDA\s+label|Phase-[I123]|human)\b/gi

/** True when a PK source note cites human data that it does not negate. */
export function hasHumanPkSource(sourceNote: string): boolean {
  return [...sourceNote.matchAll(PK_HUMAN_SOURCE_RE)].some(
    (m) => !isNegatedAt(sourceNote, m.index ?? 0, (m.index ?? 0) + m[0].length),
  )
}

/**
 * Determine whether a catalog compound's highest verified primary research
 * evidence is `clinical` (human trial / PK / approved label) or `preclinical`
 * (in vitro / animal models), derived strictly from verified catalog and PK records.
 */
export function resolvePrimaryResearchTier(
  peptideOrSlug: Pick<Peptide, 'slug'> | Peptide,
): { tier: 'clinical' | 'preclinical'; method: string } {
  const full =
    'shortDescription' in peptideOrSlug
      ? peptideOrSlug
      : getPeptideBySlug(peptideOrSlug.slug)

  if (full?.fdaApproved) {
    return {
      tier: 'clinical',
      method: 'FDA-approved clinical indication and human registration trials',
    }
  }

  const allText = full
    ? [
        full.shortDescription ?? '',
        full.description ?? '',
        ...(full.background ?? []),
        ...(full.keyResearch ?? []),
        ...(full.faqs ?? []).map((f) => `${f.q} ${f.a}`),
      ].join(' ')
    : ''

  const explicitPreclinical = EXPLICIT_PRECLINICAL_RE.test(allText)
  if (!explicitPreclinical && hasClinicalSignal(allText)) {
    return {
      tier: 'clinical',
      method: 'Peer-reviewed human clinical trial or human PK/PD literature',
    }
  }

  const pk = getPk(peptideOrSlug.slug)
  if (
    pk &&
    pk.halfLifeHours !== null &&
    !explicitPreclinical &&
    hasHumanPkSource(pk.sourceNote)
  ) {
    return {
      tier: 'clinical',
      method: pk.sourceNote,
    }
  }

  return {
    tier: 'preclinical',
    method: 'Preclinical (in vitro and animal model) research literature',
  }
}

/**
 * Primary empirical research claims for a catalog monograph (`CLIN` or `PRE`).
 * Includes the compound's primary pharmacodynamic research evidence claim and,
 * when a verified human half-life record exists in `lib/pharmacokinetics.ts`,
 * the pharmacokinetic elimination half-life claim.
 */
export function primaryResearchClaims(
  peptideOrSlug: Pick<Peptide, 'slug'> | Peptide,
): Claim[] {
  const full =
    'shortDescription' in peptideOrSlug
      ? peptideOrSlug
      : getPeptideBySlug(peptideOrSlug.slug)
  const slug = peptideOrSlug.slug
  const ver = catalogVerification(full)
  const retrievedAt = ver?.checkedAt ?? CATALOG_RESEARCH_CURATED_AT
  const { tier, method } = resolvePrimaryResearchTier(full ?? peptideOrSlug)

  const claims: Claim[] = [
    {
      field: 'primary_research_evidence',
      value:
        tier === 'clinical'
          ? 'Human clinical trial / PK literature'
          : 'Preclinical model literature',
      tier,
      freshness: 'current',
      estimate_kind: 'pharmacodynamic',
      scope_note:
        tier === 'clinical'
          ? 'Peer-reviewed human clinical trial or clinical pharmacokinetic evidence. Educational reference, not medical advice.'
          : SCOPE_NOTES.preclinical,
      provenance: {
        source_type: tier === 'clinical' ? 'trial' : 'publication',
        source_name: full?.fdaApproved
          ? 'FDA label & peer-reviewed clinical trials'
          : tier === 'clinical'
            ? 'ClinicalTrials.gov / peer-reviewed human literature'
            : 'PubMed preclinical literature',
        source_url: `/catalog/${slug}`,
        retrieved_at: retrievedAt,
        method,
        schema_version: SCHEMA_VERSION,
      },
    },
  ]

  const pk = getPk(slug)
  if (pk && pk.halfLifeHours !== null) {
    const mid = halfLifeMidpoint(pk.halfLifeHours)
    claims.push({
      field: 'elimination_half_life',
      value: mid,
      unit: 'h',
      range: [pk.halfLifeHours.low, pk.halfLifeHours.high],
      tier,
      freshness: 'current',
      estimate_kind: 'pharmacokinetic',
      scope_note:
        tier === 'clinical'
          ? `${pk.sourceNote}. Educational reference estimate, not dosing guidance.`
          : SCOPE_NOTES.preclinical,
      provenance: {
        source_type: tier === 'clinical' ? 'trial' : 'publication',
        source_name: pk.sourceNote,
        source_url: `/catalog/${slug}`,
        retrieved_at: retrievedAt,
        method: 'Published elimination half-life range',
        schema_version: SCHEMA_VERSION,
      },
    })
  }

  return claims
}

/**
 * Every tiered claim a monograph renders:
 *   1. PubChem-verified identity claims (`REF`)
 *   2. Primary research claims (`CLIN` / `PRE`)
 *   3. Optional calculator preset community conventions (`COMM`), when present
 */
export function catalogClaims(peptide: Pick<Peptide, 'slug'> | Peptide): Claim[] {
  const preset = reconPresetFor(peptide.slug)
  return [
    ...identityClaims(peptide),
    ...primaryResearchClaims(peptide),
    ...(preset ? publishedPresetClaims(preset) : []),
  ]
}

/**
 * Which claims count toward a monograph's primary evidence floor (§3):
 *   • Excludes `identity` (`REF`) scaffolding so the floor reflects empirical
 *     research evidence rather than molecular weight (§3).
 *   • Excludes optional calculator preset conventions (`community` tier with
 *     `dose_convention` or `commercial` estimate_kind) so optional sidebar
 *     calculator presets do not drag clinical/Phase 3 monographs down to
 *     `Evidence floor: Community`.
 */
export function isLoadBearing(claim: Claim): boolean {
  if (claim.estimate_kind === 'identity') return false
  if (
    claim.tier === 'community' &&
    (claim.estimate_kind === 'dose_convention' || claim.estimate_kind === 'commercial')
  ) {
    return false
  }
  return true
}

/** Predicate selecting optional community/protocol convention notes (`COMM`). */
export function isCommunityContextClaim(claim: Claim): boolean {
  return (
    claim.tier === 'community' &&
    (claim.estimate_kind === 'dose_convention' || claim.estimate_kind === 'commercial')
  )
}

export interface MonographEvidenceSummary {
  /** All claims on the monograph (identity + primary research + community presets). */
  allClaims: Claim[]
  /** Identity + primary research claims (`REF` + `CLIN`/`PRE`). */
  primaryClaims: Claim[]
  /** Optional community calculator preset claims (`COMM`). */
  communityClaims: Claim[]
  /** Load-bearing primary evidence floor (`CLIN` or `PRE`). */
  primaryFloor: EvidenceFloor | null
  /** Count of verified PubChem identity claims (`REF`). */
  referenceCount: number
  /** Count of optional community preset notes (`COMM`). */
  communityCount: number
  /** Highest verified primary research tier (`clinical` or `preclinical`). */
  researchTier: Tier
}

/**
 * Structured monograph evidence summary separating the load-bearing primary
 * research tier (`REF` chemistry + `CLIN`/`PRE` evidence) from optional
 * community/protocol preset conventions (`COMM`).
 */
export function monographEvidenceSummary(
  peptide: Pick<Peptide, 'slug'> | Peptide,
): MonographEvidenceSummary {
  const idClaims = identityClaims(peptide)
  const resClaims = primaryResearchClaims(peptide)
  const preset = reconPresetFor(peptide.slug)
  const commClaims = preset ? publishedPresetClaims(preset) : []
  const primaryClaims = [...idClaims, ...resClaims]
  const allClaims = [...primaryClaims, ...commClaims]

  return {
    allClaims,
    primaryClaims,
    communityClaims: commClaims,
    primaryFloor: computeEvidenceFloor(primaryClaims, isLoadBearing),
    referenceCount: idClaims.length,
    communityCount: commClaims.length,
    researchTier: resClaims[0]?.tier ?? 'preclinical',
  }
}
