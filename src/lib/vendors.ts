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
// NO COMMISSIONS (since 2026-12-18): no vendor carries an affiliate deal or a
// paid placement, and every outbound link is the vendor's plain homepage. The
// `affiliate` and `spotlight` fields below are dormant scaffolding — leave them
// unset. Setting either reintroduces a commission and contradicts the
// "no commission, no paid placement" statements on /methodology, /vendors and
// /us-peptides (pinned by src/app/vendors/editorial.test.ts).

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
   * mechanics do not need spelling out. Only promise what actually lands at
   * checkout: a reader who doesn't get this is a reader we spent the standard on.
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
  sourceReview?: { checkedAt: string; finding: string }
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
// NEVER commission-based — placement is earned only by verifiable transparency.
//
//   documented → publishes third-party, per-batch COA (COA + 3rd-party + per-batch)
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
    label: 'Independently documented',
    blurb: 'Publishes a third-party, per-batch COA you can match to your specific lot.',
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
    id: 'amino-club',
    name: 'Amino Club',
    url: 'https://aminoclub.com',
    sourceReview: {
      checkedAt: '2026-12-16',
      finding: 'The homepage redirected to an age verification page. We could not confirm the stated purity.',
    },
    blurb:
      'Our lead sourcing partner is a US research-peptide distributor. It lists MZ Biolabs and Janoshik as testing labs. Check the certificate for the specific lot under review.',
    peptides: 'all',
    shipsTo: ['us'],
    trust: {
      namedLab: 'MZ Biolabs / Janoshik',
      reportBackedChecks: ['coaOnFile', 'perBatchTesting', 'thirdPartyTested'],
      // Sourced from the vendor's public claims + third-party COAs (MZ Biolabs /
      // Janoshik report numbers are independently verifiable). Not personally
      // confirmed, but COAs are externally checkable — stronger than self-report.
      coaOnFile: true, // batch-specific, lot-matched COA available before purchase
      thirdPartyTested: true, // independent labs (MZ Biolabs / Janoshik), HPLC + MS
      perBatchTesting: true, // tests every new batch, not a single "golden batch"
      purityPct: 99, // "≥99% baseline" HPLC
      reshipPolicy: true, // lost/damaged/stolen packages reshipped free
      refundPolicy: false, // Published transit replacement terms do not establish a general refund guarantee.
    },
    notes:
      'COAs are independently verifiable via the Janoshik / MZ Biolabs report number on each certificate — confirm the report for your specific lot. The merchant offers a one-time replacement for documented transit damage and excludes research panel invoices from refunds.',
    // Editorial directory and /sources count only the two scored suppliers.
    directoryListed: false,
  },
  {
    id: 'absim-peptides',
    name: 'ABSIM Peptides',
    url: 'https://absimpeptides.com',
    sourceReview: {
      checkedAt: '2026-12-16',
      finding: 'The storefront returned HTTP 403. We could not verify current certificates.',
    },
    blurb:
      'US research-peptide supplier publishing a certificate of analysis on every product listing; cGMP-compliant manufacturing, free US shipping over $200.',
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
    notes:
      'Checkout requires an account; returns are accepted within 7 days with photos.',
  },
  {
    id: 'paramount-peptides',
    name: 'Paramount Peptides',
    url: 'https://paramountpeptides.com',
    sourceReview: {
      checkedAt: '2026-12-16',
      finding: 'The site offers a certificate lookup by product or batch. A homepage purity claim cannot verify a specific lot.',
    },
    blurb:
      'This US research-peptide supplier offers a certificate lookup by product or batch number. Check the batch number and assay date on the report.',
    // Re-listed on a LIMITED, ALIGNED basis (2026-11-20). The earlier de-listing
    // (#185) was a single flag; this restores Paramount to the user-facing sourcing
    // layer but deliberately does NOT re-surface it across its whole ~40-compound
    // footprint, where it would simply shadow the two featured partners on the
    // crowded recovery staples. Instead the `peptides` set below is scoped to where
    // Paramount is the ALIGNED source: (a) the incretins, our highest-intent traffic,
    // where Paramount supplies real deep links and is a second documented, deep-linked
    // option on exactly the GLP-1/2/3 pages ABSIM doesn't stock; and (b) Paramount's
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
      // GLP-1 / incretin — real deep links, highest-intent (coded GLP-1 S / 2 T / 3 R)
      'semaglutide', 'tirzepatide', 'retatrutide', 'cagrilintide',
      // GH-axis / growth factors — Paramount's differentiated strength
      'tesamorelin', 'ipamorelin', 'igf-1-lr3', 'follistatin',
      // longevity / metabolic + Khavinson bioregulators — its signature catalog
      'mots-c', 'foxo4-dri', 'epitalon', 'cardiogen', 'thymogen', 'thymalin',
      // high-traffic recovery staples — a third documented source on the busiest pages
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
    shippingRestrictions: 'US and Puerto Rico only.',
    // "Certificate of Analysis Lookup": search by lot number or product name.
    // Confirmed on the vendor's own site 2026-12-18.
    coaUrl: 'https://paramountpeptides.com/coa/',
    trust: {
      // Set only from Paramount's own published claims (homepage + searchable
      // test-results / guarantee copy). Not independently confirmed.
      coaOnFile: true, // COAs "searchable by product or batch number"
      thirdPartyTested: true, // "Every batch undergoes independent third-party testing" (lab unnamed — see notes)
      perBatchTesting: true, // per-batch, COAs keyed to the batch number
      purityPct: 99, // "≥99% purity by HPLC"
      reshipPolicy: false, // no reship/lost-package guarantee stated
      refundPolicy: true, // guarantee: a failing independent HPLC refunds the order + shipping (and the test fee)
    },
    notes:
      'Ships FedEx 2Day to the US and Puerto Rico only. Independent testing is stated but the lab is not named on the public pages; verify the COA for your batch number before use.',
  },
  {
    id: 'peptide-pro',
    name: 'Peptide Pro',
    url: 'https://peptidepro.io',
    sourceReview: {
      checkedAt: '2026-12-16',
      finding: 'The site lists product certificates and says it emails a certificate with each order. Check that its lot number matches the sample.',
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

/** Vendors known to carry a given peptide, best-trust first. */
export function getVendorsForPeptide(slug: string): Vendor[] {
  // Reference-only on the Play (TWA) build: no outbound vendor/affiliate links.
  if (IS_APP_BUILD) return []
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
