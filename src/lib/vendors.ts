import { paramountReport } from './vendor-report'
// Vendor / affiliate directory for AmericanPeptide.com
//
// Forward-compatible scaffold for an affiliate-backed "where to source" layer.
// The platform does not sell peptides; this models EXTERNAL vendors so the site
// can point researchers to sources and — critically — rank them by the same
// trust signals the rest of the site champions (third-party COAs, independent
// testing, purity, policies) rather than by commission.
//
// Discipline, same as the catalog (see lib/peptides.ts): NO fabricated vendor,
// affiliate, or pricing data. Every trust flag below is set from a claim the
// vendor actually publishes, with the source noted inline; anything unconfirmed
// goes in `notes` rather than into a flag.
//
// AFFILIATE LINKS (restored 2026-12-31): ABSIM, Paramount and BioLongevity
// carry active referral links. Outbound "Visit" anchors go through /go/<id>,
// which 302s to the referral URL. Ranking and trustScore() still ignore
// commission. `spotlight` stays unset — paid placement is a separate lever
// and is not in use. Every surface that renders an active affiliate link
// must show the FTC disclosure and rel="sponsored nofollow".

import { IS_APP_BUILD } from '@/lib/platform'
import { goUrl } from '@/lib/redirect-origin'
import { getPeptideBySlug, type SyntheticFeature } from '@/lib/peptides'
import { TRUST_RUBRIC, trustScore, type TrustRubricRow, type TrustSignalKey, type VendorTrust } from './vendor-trust'

export * from './vendor-trust'

/** Region codes a vendor ships to (ISO-ish, plus 'global'). */
export type ShipRegion = 'us' | 'eu' | 'uk' | 'ca' | 'au' | 'asia' | 'global'

/** Reader-facing label for each ship region. */
export const SHIP_REGION_LABEL: Record<ShipRegion, string> = {
  us: 'US',
  eu: 'EU',
  uk: 'UK',
  ca: 'Canada',
  au: 'Australia',
  asia: 'Asia',
  global: 'Worldwide',
}

/**
 * A short "ships to …" phrase for a vendor. Collapses to "Ships worldwide" when
 * the vendor claims global coverage, otherwise lists the regions it names. Read
 * straight from the vendor's own published shipping scope — never inferred.
 */
export function shipsToLabel(v: Vendor): string {
  if (v.shipsTo.includes('global')) return 'Ships worldwide'
  const regions = v.shipsTo.map((r) => SHIP_REGION_LABEL[r])
  return regions.length ? `Ships to ${regions.join(', ')}` : ''
}

export interface VendorAffiliate {
  /** Internal tracked redirect path, e.g. "/go/<id>". */
  trackedPath?: string
  /** The destination referral/affiliate URL that trackedPath redirects to. */
  url?: string
  /**
   * Per-compound referral links, keyed by catalog slug — a reader who clicks
   * from the GHK-Cu monograph lands on the vendor's GHK-Cu product page rather
   * than its homepage, with the referral intact.
   *
   * Resolved through the same /go/<id> chokepoint (with ?p=<slug>), never
   * emitted raw, so the redirect stays server-side and the destination is only
   * ever a value from this map — a slug we don't recognize falls back to `url`
   * rather than redirecting anywhere a caller names.
   *
   * Only add a slug whose deep link the partner actually supplied. A guessed
   * product URL is a broken landing page and an unpaid referral.
   */
  productUrls?: Record<string, string>
  /** Display label for a listing whose formulation differs from the catalog entry. */
  productLabels?: Record<string, string>
  /** Coupon / referral code, if any. */
  code?: string
  /**
   * Reader-facing offer this link carries, if any (e.g. a negotiated discount).
   * Keep it to the benefit — `code` renders directly beneath it, so the
   * mechanics do not need spelling out. Only promise what the supplier will
   * honor: a reader who doesn't get this is a reader we spent the standard on.
   */
  offer?: string
  /** True once a paid affiliate relationship is active — the disclosure gate. */
  active: boolean
}

export interface Vendor {
  id: string
  name: string
  /** Public homepage (NOT the affiliate link). */
  url: string
  /** Public page review only. Never used as the date of a batch assay. */
  sourceReview?: {
    checkedAt: string
    finding: string
    /**
     * True only when `finding` records that we opened one of the supplier's
     * certificates. A lookup page, a certificate list or a promise to email one
     * is not enough. While false, every surface that prints the score prints
     * CERTIFICATES_NOT_VERIFIED beside it (see certificateCaveat).
     */
    certificatesChecked: boolean
    /** A sample-level match must not imply general coverage or unlock a supplier rating. */
    lotReport?: { lot: string, code: string, lab: string, url: string }
  }
  /** One-line positioning. */
  blurb: string
  /** Peptide slugs this vendor is known to carry; 'all' for broad catalogs. */
  peptides: string[] | 'all'
  shipsTo: ShipRegion[]
  shippingRestrictions?: string
  /**
   * The vendor's own certificate-lookup page, when it publishes one single URL
   * for finding a COA (by product, lot or batch). Leave unset when certificates
   * live only on each product listing: the outbound block then shows just the
   * homepage link, never a second button pointing at the same place.
   */
  coaUrl?: string
  trust: VendorTrust
  affiliate?: VendorAffiliate
  /**
   * Surface this vendor in the catalog "where to source" directory listings.
   * Defaults true. Set false for ONBOARDING partners that are surfaced only via
   * curated placements (e.g. the GLP-1 hub) and resolved through /go/<id> — they
   * should not also appear as a trust-ranked product tile in the catalog, where
   * a registration flow reads as just another "buy a vial" link.
   */
  directoryListed?: boolean
  /**
   * Catalog slugs where this vendor gets a PAID, PROMINENT placement — pinned
   * above the trust tiers and labeled "Featured partner".
   *
   * This is the one place commercial priority is allowed to move placement, and
   * the deal is that it is always disclosed:
   *   - it NEVER touches trustScore() or vendorTier() — the vendor's honest tier
   *     and score render on the featured card exactly as they do anywhere else;
   *   - the card is explicitly badged as a paid placement, not "best trust";
   *   - it is gated by canSpotlight() — a vendor in the 'unvetted' tier cannot
   *     buy prominence, no matter what.
   * Ranking below the pin stays purely transparency-derived.
   */
  spotlight?: string[]
  /**
   * Why this vendor holds the featured slot — the diligence a checkbox column
   * can't carry: who we know there, what their payment rails imply. Rendered on
   * the featured card next to the score, never in place of it. State the
   * finding, not the reasoning behind it: a sentence or two, specific and true.
   */
  spotlightNote?: string
  /** Editorial caveats — what to watch for, what's unverified. */
  notes?: string
}

// ── Trust tiers ─────────────────────────────────────────────────────────────────
// A legible HIERARCHY derived from the same transparency signals as trustScore —
// so a growing affiliate list groups into meaningful bands instead of one flat
// ranking. Tiers are presentational; trustScore remains the within-tier sort key.
// NEVER commission-based — placement comes only from what the supplier publishes.
//
//   documented → says it publishes third-party COAs by batch (COA + 3rd-party + per-batch)
//   claimed    → states third-party testing OR COAs, not yet independently confirmed
//   unvetted   → insufficient public transparency signals to place higher
export type VendorTier = 'documented' | 'claimed' | 'unvetted'

export interface VendorTierMeta {
  id: VendorTier
  label: string
  blurb: string
}

/** Ordered best → least; drives grouping order in the UI. */
export const VENDOR_TIERS: VendorTierMeta[] = [
  {
    id: 'documented',
    label: 'Publishes per-batch COAs',
    blurb: 'Says it publishes third-party certificates by batch. We have not verified them independently.',
  },
  {
    id: 'claimed',
    label: 'Vendor-claimed testing',
    blurb: 'States third-party testing or COAs — not yet independently confirmed here.',
  },
  {
    id: 'unvetted',
    label: 'Unvetted',
    blurb: 'Insufficient public transparency signals to place higher.',
  },
]

/** Derive a vendor's trust tier from its transparency signals (never commission). */
export function vendorTier(v: Vendor): VendorTier {
  const t = v.trust
  if (t.coaOnFile && t.thirdPartyTested && t.perBatchTesting) return 'documented'
  if (t.thirdPartyTested || t.coaOnFile) return 'claimed'
  return 'unvetted'
}

/**
 * The rubric evaluated for a specific vendor — each row plus whether this vendor
 * earned it. Powers the review-page scorecard; the earned points sum to
 * trustScore(v) by construction, so the two can never disagree.
 */
export function trustSignals(
  v: Vendor,
): (TrustRubricRow & { earned: boolean })[] {
  return TRUST_RUBRIC.map((r) => ({ ...r, earned: Boolean(v.trust[r.key]) }))
}

/** Printed beside the score wherever it renders, until we have opened a certificate. */
export const CERTIFICATES_NOT_VERIFIED = 'Certificates not verified'

/** The caveat a vendor's score must carry, including the limits of a single sample match. */
export function certificateCaveat(v: Vendor): string | null {
  if (!v.sourceReview?.certificatesChecked) return CERTIFICATES_NOT_VERIFIED
  return v.sourceReview.lotReport ? 'One BPC-157 report checked' : null
}

/** Evidence for a criterion, independent of the points awarded for it. */
export function signalEvidence(vendor: Vendor, key: TrustSignalKey) {
  if (!vendor.trust[key]) return 'Undocumented'
  return vendor.trust.reportBackedChecks?.some(check => check === key) ? 'COA-backed' : 'Vendor-stated'
}

export function vendorSignalSummary(vendor: Vendor) {
  return trustSignals(vendor).map(signal => ({
    ...signal,
    status: signalEvidence(vendor, signal.key),
  }))
}

// ── Data ──────────────────────────────────────────────────────────────────────
// Adding an affiliate program (keep the discipline — this is the trust standard):
//   1. Capture the public homepage (`url`) AND the referral link separately.
//   2. Read the vendor's OWN published claims for each trust signal; set only the
//      flags they explicitly state. Never infer or fabricate. Note the source.
//   3. Put unverified / unconfirmed items in `notes` (e.g. lab unnamed, COA not
//      confirmed per-lot, refund terms unread).
//   4. Set affiliate.active = true to arm the /go/<id> redirect + FTC disclosure +
//      rel="sponsored nofollow". Leave false for a plain editorial reference.
//   5. trustScore() + vendorTier() rank and band it automatically — no manual
//      ordering. Verify with `npx tsc --noEmit`.
//   6. ONLY for a paid prominence deal: list the slugs it covers in `spotlight`.
//      That pins a labeled "Featured partner" card above the tiers and changes
//      nothing about the vendor's score, tier, or the ranking beneath it.
//
// Template for a new entry:
//
//   {
//     id: 'example-labs',
//     name: 'Example Labs',
//     url: 'https://example.com',
//     blurb: 'Research peptides with per-batch third-party COAs.',
//     peptides: ['bpc-157', 'tb-500'],          // or 'all'
//     shipsTo: ['us', 'global'],
//     trust: {
//       coaOnFile: true, thirdPartyTested: true, perBatchTesting: true,
//       purityPct: 99, reshipPolicy: true, refundPolicy: false,
//     },
//     affiliate: { trackedPath: '/go/example-labs', code: 'AMPEP', active: false },
//     notes: 'Verify the COA lot matches your vial before use.',
//   }

export const VENDORS: Vendor[] = [
  {
    id: 'absim-peptides',
    name: 'ABSIM Peptides',
    url: 'https://absimpeptides.com',
    sourceReview: {
      checkedAt: '2026-12-16',
      finding: 'The storefront returned HTTP 403. We could not verify current certificates.',
      certificatesChecked: false,
    },
    blurb:
      'US research-peptide supplier. ABSIM says every product listing carries a certificate of analysis and that its manufacturing is cGMP-compliant. It offers free US shipping over $200.',
    // Scoped to the single compounds on ABSIM's live /shop that exist in our
    // catalog (19). Their seven multi-compound blends — ASP-3P, ASP-2P, KLOW,
    // GLOW, BPC-157+TB-500, CJC/Ipamorelin, Tesamorelin/Ipamorelin — have no
    // single catalog slug to point at, so they're deliberately not mapped. They
    // notably do NOT carry semaglutide, tirzepatide, or retatrutide.
    peptides: [
      'bpc-157', 'tb-500', 'ghk-cu', 'ipamorelin', 'cjc-1295-no-dac',
      'tesamorelin', 'sermorelin', 'mots-c', 'ss-31', 'nad-plus',
      'aod-9604', 'epitalon', 'semax', 'selank', 'dsip', 'pt-141', 'kpv',
      'thymosin-alpha-1', 'ara-290',
    ],
    shipsTo: ['us'],
    trust: {
      // Sourced from the vendor's own published pages (homepage, /about, /faq,
      // /shipping-policy, /refunds-returns) and the "Certificate of Analysis"
      // tab on each product page. NOT independently confirmed. Only flags they
      // explicitly state are set.
      coaOnFile: true, // every product page publishes a COA under a dedicated tab
      thirdPartyTested: false, // "tested to meet strict quality standards" — no independent lab claimed or named
      perBatchTesting: false, // one static COA image per product (e.g. BPC-157-1.jpg), not lot-matched
      // purityPct omitted — no HPLC purity figure stated anywhere in site copy
      reshipPolicy: false, // no reship guarantee; carrier-claim process only, and porch theft explicitly disclaimed
      refundPolicy: true, // published Refunds and Returns policy (wrong item / defect / damage, within 7 days)
    },
    affiliate: {
      trackedPath: '/go/absim-peptides',
      // `campaign=ampep` is a reporting tag for the partner's dashboard; it rides
      // alongside the referral param, which is what earns the commission.
      url: 'https://absimpeptides.com/?ref=americanpeptide&campaign=ampep',
      active: true,
    },
    notes:
      'Ordering requires an account; returns are accepted within 7 days with photos.',
  },
  {
    id: 'paramount-peptides',
    name: 'Paramount Peptides',
    url: 'https://paramountpeptides.com',
    sourceReview: {
      checkedAt: '2026-12-31',
      finding: 'We opened both pages of the BPC-157 certificate. Accumark’s record GT6Y-MM3H matched lot BPC10N062226. We did not examine a physical vial or any other lot.',
      certificatesChecked: true,
      lotReport: paramountReport,
    },
    blurb:
      'This US research-peptide supplier offers a certificate lookup by product or batch number. Check the batch number and assay date on the report.',
    // Re-listed on a LIMITED, ALIGNED basis (2026-11-20). The earlier de-listing
    // (#185) was a single flag; this restores Paramount to the user-facing sourcing
    // layer but deliberately does NOT re-surface it across its whole ~40-compound
    // footprint, where it would simply shadow the other suppliers on the
    // crowded recovery staples. Instead the `peptides` set below is scoped to where
    // Paramount is the ALIGNED source: (a) the incretins, recorded because
    // the storefront lists them but never surfaced (UNSOURCED_SLUGS); and (b) Paramount's
    // distinctive GH-axis / growth-factor and longevity / Khavinson-bioregulator
    // catalog, the compounds that set it apart rather than the ones every US vendor
    // carries. `directoryListed` is left at its default (true) — the scoping, not the
    // flag, is what keeps the inclusion limited. The full discovered mapping is kept
    // in the comment below so widening coverage is a one-line edit, never re-research.
    //
    // ALIGNED SUBSET — the catalog pages Paramount is promoted on.
    // Scoped to compounds Paramount's public storefront actually lists (the "shop all
    // peptides" collection), never 'all'. The three incretin analogues sell under
    // coded names (GLP-1 S / GLP-2 T / GLP-3 R). Blends/bundles (Wolverine / GLOW /
    // KLOW / tri-compound tablets) and off-catalog compounds (SLU-PP-332, tesofensine,
    // α-Klotho, the Regulator Series, etc.) are not mapped — no slug to point them at.
    peptides: [
      // GLP-1 / incretin (coded GLP-1 S / 2 T / 3 R). Recorded, never surfaced: see UNSOURCED_SLUGS.
      'semaglutide', 'tirzepatide', 'retatrutide', 'cagrilintide',
      // GH-axis / growth factors — Paramount's differentiated strength
      'tesamorelin', 'ipamorelin', 'igf-1-lr3', 'follistatin',
      // longevity / metabolic + Khavinson bioregulators — its signature catalog
      'mots-c', 'foxo4-dri', 'epitalon', 'cardiogen', 'thymogen', 'thymalin',
      // high-traffic recovery staples — another source on the busiest pages
      'bpc-157', 'tb-500', 'ghk-cu',
    ],
    // FULL DISCOVERED MAPPING (kept for a one-line widening; not currently promoted).
    // Everything Paramount's storefront lists that maps to a catalog slug:
    //   incretin:        semaglutide, tirzepatide, retatrutide, cagrilintide
    //   recovery:        bpc-157, tb-500, ghk-cu, kpv, ll-37
    //   GH-axis/GHRH:    cjc-1295-no-dac, cjc-1295-with-dac, ipamorelin, tesamorelin,
    //                    sermorelin, hexarelin, ghrp-2, mk-677, mgf
    //   growth factors:  igf-1-lr3, follistatin
    //   metabolic/long.: 5-amino-1mq, aod-9604, nad-plus, mots-c, foxo4-dri
    //   nootropic/neuro: semax, selank, dsip, dihexa, oxytocin, vip
    //   bioregulators:   epitalon, cardiogen, thymogen, thymalin, thymosin-alpha-1
    //   hormone/sexual:  pt-141, melanotan-2, kisspeptin-10, gonadorelin
    shipsTo: ['us'],
    shippingRestrictions: 'US shipping only.',
    // "Certificate of Analysis Lookup": search by lot number or product name.
    // Confirmed on the vendor's own site 2026-12-18.
    coaUrl: 'https://paramountpeptides.com/coa/',
    trust: {
      // The one matching record establishes availability only. Keep namedLab
      // unset here so that unrelated compounds cannot inherit the lab attribution.
      reportBackedChecks: ['coaOnFile'],
      coaOnFile: true, // COAs "searchable by product or batch number"
      thirdPartyTested: true, // "Every batch undergoes independent third-party testing"
      perBatchTesting: true, // per-batch, COAs keyed to the batch number
      purityPct: 99, // "≥99% purity by HPLC"
      reshipPolicy: false, // no reship/lost-package guarantee stated
      refundPolicy: true, // guarantee: a failing independent HPLC refunds the order + shipping (and the test fee)
    },
    affiliate: {
      trackedPath: '/go/paramount-peptides',
      // paramountpeptides.com 301s to paramount-online.com and keeps ?ref=.
      url: 'https://paramountpeptides.com/?ref=AMERICANPEPTIDE&campaign=ampep',
      active: true,
    },
    notes:
      'The shipping policy allows carrier substitutions. The Accumark record covers one submitted BPC-157 sample.',
  },
  {
    id: 'biolongevity-labs',
    name: 'BioLongevity Labs',
    url: 'https://biolongevitylabs.com',
    sourceReview: {
      checkedAt: '2026-12-31',
      finding:
        'The public COA library lists batch certificates and names AV Analytics as the current independent lab. The historical Ara-290 PDF reviewed separately could not be matched to a production lot.',
      certificatesChecked: false,
    },
    blurb:
      'US research-peptide supplier. BioLongevity says every batch is tested by an independent laboratory, publishes batch certificates in a public COA library, and reships when the carrier confirms a lost package.',
    // Standalone catalog compounds and historically mapped blends listed on the
    // public shop (checked 2026-12-31). Coded incretins, capsules/sprays and
    // off-catalog bioregulators are not mapped. Out-of-stock listings that still
    // have a product page stay in the coverage set; a match does not guarantee stock.
    peptides: [
      'bpc-157', 'tb-500', 'ghk-cu', 'ipamorelin', 'cjc-1295-no-dac',
      'tesamorelin', 'sermorelin', 'ghrp-2', 'ghrp-6', 'mots-c', 'ss-31',
      'nad-plus', 'aod-9604', 'epitalon', 'semax', 'selank', 'dsip', 'pt-141',
      'kpv', 'thymosin-alpha-1', 'ara-290', 'melanotan-1', 'melanotan-2',
      'igf-1-lr3', 'foxo4-dri', '5-amino-1mq', 'll-37', 'vip', 'kisspeptin-10',
      'oxytocin', 'cardiogen', 'cartalax', 'cortagen', 'pancragen', 'pinealon',
      'prostamax', 'testagen', 'vesugen', 'vilon', 'thymogen',
      'glow', 'bpc-157-tb-500', 'cjc-1295-ipamorelin', 'tesamorelin-ipamorelin',
      'apelin-13',
    ],
    shipsTo: ['us', 'ca'],
    shippingRestrictions: 'Ships to the US, plus a limited set of countries including Canada.',
    coaUrl: 'https://biolongevitylabs.com/coa',
    trust: {
      // FAQ, /coa, /coa-process and /quality, checked 2026-12-31. Not independently
      // confirmed by opening a lot report.
      coaOnFile: true, // public COA library, searchable by compound or batch
      thirdPartyTested: true, // AV Analytics named; SafeCert Labs and BioRegen also named
      perBatchTesting: true, // "batch specific, not product specific"
      namedLab: 'AV Analytics',
      reshipPolicy: true, // carrier-confirmed non-delivery reshipped at no cost
      refundPolicy: false, // shipped research compounds are not returnable
    },
    affiliate: {
      trackedPath: '/go/biolongevity-labs',
      url: 'https://biolongevitylabs.com/r/americanpeptide?campaign=ampep',
      active: true,
    },
    notes:
      'Research compounds are not returnable. Damaged or mismatched shipments are handled by support. Match the batch certificate in the COA library before use.',
  },
  {
    id: 'peptide-pro',
    name: 'Peptide Pro',
    url: 'https://peptidepro.io',
    sourceReview: {
      checkedAt: '2026-12-16',
      finding: 'The site lists product certificates and says it emails a certificate with each order. Check that its lot number matches the sample.',
      certificatesChecked: false, // saw the certificate list; the finding records no certificate opened
    },
    blurb:
      'For researchers 21+ only. Peptide Pro reports independent testing for each lot. Reshipment requires paid package protection.',
    // /shop/ product pages checked against catalog CAS numbers on 2026-12-13.
    // Exclude ambiguous forms, blends and coded listings.
    peptides: [
      'ara-290', 'bpc-157', 'cagrilintide', 'dsip', 'ghk-cu', 'ghrp-2',
      'ghrp-6', 'gonadorelin', 'hexarelin', 'ipamorelin', 'kpv', 'mk-677',
      'mots-c', 'oxytocin', 'pt-141', 'semax', 'tesamorelin', 'thymosin-alpha-1',
    ],
    shipsTo: ['us'],
    shippingRestrictions: 'Contiguous US except MA and CT. No PO boxes, APO/FPO or forwarding.',
    trust: {
      // /product-certificates/ lists reports. /testing/ describes the testing
      // program. No independently checked lot or consistent purity across /faqs/ and /testing/.
      coaOnFile: true,
      thirdPartyTested: true,
      perBatchTesting: true,
      reshipPolicy: true, // /shipping-policy/ requires paid protection and a claim within seven days
      refundPolicy: false, // /return-policy/ excludes general refunds
    },
    notes:
      'Peptide Pro says it emails a lot-specific certificate with each order. Its FAQ and testing page give different purity thresholds. Check the report for your lot. Only protected shipments qualify for replacement, and losses must be reported within seven days.',
    directoryListed: false,
  },
]

// ── What "all" actually means ─────────────────────────────────────────────────
//
// `peptides: 'all'` is a claim WE make on a broad-catalog vendor's behalf — a
// shorthand for "stocks the research-peptide market", not a per-SKU list they
// published. Taken literally it credits a research-peptide distributor with
// carrying every entry in the catalog, including compounds nobody sells that
// way: recombinant biologics grown in bioreactors, monoclonal antibodies, and
// the endogenous hormones the catalog documents for reference. Rendering
// "where to source" on those pages asserts availability we never verified,
// which is precisely the unearned claim the rest of this file exists to refuse.
//
// So 'all' is bounded by what the CATALOG DATA already knows, rather than by a
// hand-maintained list that would silently rot as entries are added:
//
//   1. The `peptide-hormone` class — native hormones carried for synthesis and
//      medicinal-chemistry education. That class page says in its own words that
//      it is not purchasing guidance; this makes the sourcing layer agree.
//   2. Compounds whose synthetic route is not peptide synthesis at all —
//      `Recombinant protein` and `Monoclonal antibody`. A peptide distributor
//      does not run a mammalian-cell expression line.
//
// Deliberately still covered: `Small molecule` (NAD+ and 5-amino-1MQ are staples
// of exactly these catalogs) and `Tissue extract` (the bioregulator market).
// Excluding those would under-claim, which is its own kind of wrong.
//
// This bounds ONLY the 'all' shorthand. An explicit `peptides: [...]` list is
// the vendor's own published claim and is always honored verbatim — if a vendor
// states it carries insulin, that is their statement to make, not ours.

const NON_PEPTIDE_ROUTES: SyntheticFeature[] = [
  'Recombinant protein',
  'Monoclonal antibody',
]

/**
 * Whether a broad-catalog ('all') vendor can be credited with carrying `slug`.
 * Unknown slugs stay covered — absence from the catalog is not evidence about
 * how a compound is made, and every real caller passes a catalog slug.
 */
export function coveredByBroadCatalog(slug: string): boolean {
  const p = getPeptideBySlug(slug)
  if (!p) return true
  if (p.categories.includes('peptide-hormone')) return false
  return !p.syntheticFeatures?.some((f) => NON_PEPTIDE_ROUTES.includes(f))
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Compounds we name no supplier for, whatever a vendor lists. getVendorsForPeptide
 * returns [] for each, which also empties the agent's rank_vendors tool, and
 * listedPeptides drops them from vendor profiles so the counts there match the
 * directory's.
 */
export const UNSOURCED_SLUGS: readonly string[] = ['semaglutide', 'tirzepatide', 'retatrutide', 'cagrilintide']

/** The compounds a vendor's explicit list covers on this site, without UNSOURCED_SLUGS. */
export function listedPeptides(v: Vendor): string[] | 'all' {
  return v.peptides === 'all' ? 'all' : v.peptides.filter((slug) => !UNSOURCED_SLUGS.includes(slug))
}

/** Vendors known to carry a given peptide, best-trust first. [] for UNSOURCED_SLUGS. */
export function getVendorsForPeptide(slug: string): Vendor[] {
  // Reference-only on the Play (TWA) build: no outbound vendor/affiliate links.
  if (IS_APP_BUILD || UNSOURCED_SLUGS.includes(slug)) return []
  return VENDORS.filter(
    (v) =>
      v.directoryListed !== false &&
      (v.peptides === 'all'
        ? coveredByBroadCatalog(slug)
        : v.peptides.includes(slug)),
  ).sort((a, b) => trustScore(b) - trustScore(a))
}

/**
 * Minimum vendors a compound needs before a /sources page earns its place. A
 * one-row "ranking" isn't a comparison, so single-vendor compounds get no page.
 */
export const SOURCING_PAGE_MIN_VENDORS = 2

/**
 * Whether a compound has a real field to rank — the single gate behind the
 * /sources index, its static params, the sitemap, and the monograph's deep link.
 * Keeping one definition is what stops a link from pointing at a 404.
 */
export function hasSourcingPage(slug: string): boolean {
  return getVendorsForPeptide(slug).length >= SOURCING_PAGE_MIN_VENDORS
}

/** All directory-listed vendors, best-trust first. */
export function vendorsRanked(): Vendor[] {
  // Reference-only on the Play (TWA) build: no outbound vendor/affiliate links.
  if (IS_APP_BUILD) return []
  return VENDORS.filter((v) => v.directoryListed !== false).sort(
    (a, b) => trustScore(b) - trustScore(a),
  )
}

/**
 * A single vendor by id, for curated ONBOARDING placements outside the catalog
 * directory (e.g. the GLP-1 hub). Returns undefined on the Play (TWA) build so
 * onboarding callers fall back to a non-affiliate placeholder — matching the
 * directory's reference-only behavior there.
 */
export function getVendor(id: string): Vendor | undefined {
  if (IS_APP_BUILD) return undefined
  return VENDORS.find((v) => v.id === id)
}

/**
 * The href to use when linking to a vendor.
 * Prefer the internal tracked redirect when an affiliate relationship is active
 * (keeps the referral param server-side and lets us attach disclosure +
 * rel="sponsored nofollow" at the link); otherwise the plain public homepage.
 *
 * Pass the compound the reader is looking at and, where the partner supplied a
 * deep link for it, the redirect lands on that product page instead of the
 * homepage — the difference between "here's a store that has it" and "here's
 * the thing you were reading about". Slugs without a deep link fall through to
 * the vendor's normal destination, so passing one is always safe.
 */
export function vendorHref(v: Vendor, slug?: string): string {
  if (v.affiliate?.active && v.affiliate.trackedPath) {
    const path =
      slug && (v.affiliate.productUrls?.[slug] || (Array.isArray(v.peptides) && v.peptides.includes(slug)))
        ? `${v.affiliate.trackedPath}?p=${encodeURIComponent(slug)}`
        : v.affiliate.trackedPath
    // Render the chokepoint on the outbound-redirect host when one is configured
    // (americanpeptide.net), else same-origin. See lib/redirect-origin.
    return goUrl(path)
  }
  return v.url
}

/** Whether a vendor link is a disclosed affiliate link (needs FTC disclosure). */
export function isAffiliate(v: Vendor): boolean {
  return Boolean(v.affiliate?.active)
}

/**
 * rel for an outbound vendor anchor: `sponsored nofollow` only when the link is
 * a disclosed affiliate link. A plain editorial link must not claim to be paid.
 */
export function vendorRel(v: Vendor): string {
  return isAffiliate(v) ? 'sponsored nofollow noopener' : 'noopener'
}

/**
 * Vendors grouped into trust tiers (documented → claimed → unvetted), best-trust
 * first WITHIN each tier. Empty tiers are dropped. This is the dynamic hierarchy:
 * add a vendor and it self-files into the right band from its own signals — no
 * manual ordering. Pass a pre-filtered list (e.g. getVendorsForPeptide(slug)) to
 * tier a peptide-specific set.
 */
export function vendorsByTier(
  list: Vendor[] = vendorsRanked(),
): { tier: VendorTierMeta; vendors: Vendor[] }[] {
  return VENDOR_TIERS.map((tier) => ({
    tier,
    vendors: list.filter((v) => vendorTier(v) === tier.id),
  })).filter((group) => group.vendors.length > 0)
}

// ── Featured (paid) placement ─────────────────────────────────────────────────
// The single commercial lever on placement, and it is fenced in:
//   1. eligibility is earned, not bought — an 'unvetted' vendor can never be
//      featured, so the floor is "publishes COAs or states third-party testing";
//   2. the placement is labeled as paid wherever it renders, never as "best trust";
//   3. trustScore() and vendorTier() are untouched, so the ranking underneath —
//      and the vendor's own score on the featured card — stay honest.

/** Whether a vendor is eligible to hold a paid featured placement at all. */
export function canSpotlight(v: Vendor): boolean {
  return Boolean(v.affiliate?.active) && vendorTier(v) !== 'unvetted'
}

/**
 * The featured partner for a catalog slug, if one is both booked and eligible.
 * Returns undefined on the Play (TWA) build — no outbound vendor links there.
 */
export function getSpotlightVendor(slug: string): Vendor | undefined {
  if (IS_APP_BUILD) return undefined
  return VENDORS.find((v) => v.spotlight?.includes(slug) && canSpotlight(v))
}
