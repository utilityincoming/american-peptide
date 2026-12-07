// The published 100-point sourcing trust rubric. Kept apart from ./vendors
// (which imports the peptide catalog) so client tools can score signals
// without loading the catalog.

export interface VendorTrust {
  /** Testing signals supported by externally checkable reports. */
  reportBackedChecks?: readonly ('coaOnFile' | 'perBatchTesting' | 'thirdPartyTested')[]
  namedLab?: string
  /** A third-party certificate of analysis is published / available on request. */
  coaOnFile: boolean
  /** Independent (not in-house) HPLC/MS purity testing. */
  thirdPartyTested: boolean
  /** Testing is per-batch, not a single reference COA reused across lots. */
  perBatchTesting: boolean
  /** Stated / verified purity, percent (e.g. 99). Omit if undisclosed. */
  purityPct?: number
  /**
   * ISO date of the published COA this purity rests on, when the vendor dates it.
   * Feeds the purity claim's `retrieved_at` (Validation Tier Schema §4/§6) — the
   * freshness a sourcing forum never shows. Left unset until a real, dated COA is
   * on file; NEVER fabricated. Its absence is surfaced, not hidden.
   *
   * Both current vendors legitimately leave this unset, for OPPOSITE reasons, and
   * neither is a gap to be filled in later:
   *   - amino-club — our lead partner — tests per batch, so the only meaningful
   *     date is the one on the buyer's own lot certificate. A single site-wide
   *     date would misdescribe it.
   *   - absim-peptides publishes one static COA image per product and states no
   *     purity figure at all, so there is no dated claim for a date to qualify.
   * A CMS upload timestamp is not a COA issue date — don't substitute one.
   */
  coaDate?: string
  /** Reship-on-failure / lost-package policy exists. */
  reshipPolicy: boolean
  /** Refund / money-back policy exists. */
  refundPolicy: boolean
}

// ── Trust score ───────────────────────────────────────────────────────────────
// Transparent, tunable 0–100 score derived ONLY from verifiable transparency
// signals — never from commission. Weighted toward what actually protects a
// buyer: fulfillment and recourse (reship on loss, a refund policy) count for
// more than lab paperwork. A published COA is by now a market-standard marketing
// signal, and per-lot matching is not the fraud shield it's sold as — real fraud
// in the established US market is low. Independent testing still counts; a static
// COA checkbox is not the whole of trust. Keys ordered high → low. Sum to 100.
export const TRUST_WEIGHTS = {
  reshipPolicy: 30,
  refundPolicy: 25,
  thirdPartyTested: 20,
  coaOnFile: 15,
  perBatchTesting: 10,
} as const

/** 0–100 trust score from a vendor's transparency signals. */
export function trustScore(v: { trust: VendorTrust }): number {
  const t = v.trust
  let score = 0
  if (t.coaOnFile) score += TRUST_WEIGHTS.coaOnFile
  if (t.thirdPartyTested) score += TRUST_WEIGHTS.thirdPartyTested
  if (t.perBatchTesting) score += TRUST_WEIGHTS.perBatchTesting
  if (t.reshipPolicy) score += TRUST_WEIGHTS.reshipPolicy
  if (t.refundPolicy) score += TRUST_WEIGHTS.refundPolicy
  return score
}

// ── Trust rubric (reader-facing) ────────────────────────────────────────────────
// One description of what each point on the score MEANS, kept next to the weights
// so page copy (the vendor-review scorecard, any explainer) can never drift from
// the number a vendor actually earns. Points come straight from TRUST_WEIGHTS;
// ordered high → low so the scorecard reads by what protects a buyer most.
export type TrustSignalKey = keyof typeof TRUST_WEIGHTS

export interface TrustRubricRow {
  key: TrustSignalKey
  label: string
  /** Why this signal protects a researcher — positive-substance, no fear copy. */
  body: string
  pts: number
  /** Palette hook so a segmented bar stays consistent with /us-peptides. */
  color: string
}

export const TRUST_RUBRIC: TrustRubricRow[] = [
  {
    key: 'reshipPolicy',
    label: 'Reship on loss',
    body: 'A published policy for a package that arrives damaged or never arrives at all — the recourse that matters most when something goes wrong in transit.',
    pts: TRUST_WEIGHTS.reshipPolicy,
    color: 'var(--hue-orange)',
  },
  {
    key: 'refundPolicy',
    label: 'Refund policy',
    body: 'A stated money-back or returns policy you can actually hold them to, rather than an order that is final the moment it ships.',
    pts: TRUST_WEIGHTS.refundPolicy,
    color: 'var(--hue-pink)',
  },
  {
    key: 'thirdPartyTested',
    label: 'Independent testing',
    body: 'HPLC and mass spec run by an outside lab (Janoshik, MZ Biolabs) — not an in-house bench grading its own homework.',
    pts: TRUST_WEIGHTS.thirdPartyTested,
    color: 'var(--hue-sky)',
  },
  {
    key: 'coaOnFile',
    label: 'COA on file',
    body: 'A certificate of analysis you can actually pull for the product — the paperwork, not a promise.',
    pts: TRUST_WEIGHTS.coaOnFile,
    color: 'var(--hue-green)',
  },
  {
    key: 'perBatchTesting',
    label: 'Per-batch, lot-matched',
    body: 'Every batch tested and the certificate matched to your specific lot — not one reference batch reused forever.',
    pts: TRUST_WEIGHTS.perBatchTesting,
    color: 'var(--accent-indigo)',
  },
]
