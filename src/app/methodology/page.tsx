import type { Metadata } from 'next'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Ban,
  BadgeCheck,
  FlaskConical,
  Layers,
  Microscope,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import AffiliateDisclosure from '@/components/AffiliateDisclosure'
import { breadcrumbJsonLd } from '@/lib/schema'
import { CATALOG_COUNT } from '@/lib/peptides'
import { PUBCHEM_VERIFIED } from '@/lib/verification'
import { VENDORS, VENDOR_TIERS, TRUST_WEIGHTS, type VendorTier } from '@/lib/vendors'
import { TierBadge, EvidenceFloor } from '@/components/evidence'
import {
  molecularWeightClaim,
  SCHEMA_VERSION,
  TIERS as TIER_META,
  TIER_ORDER,
  type Claim,
  type Tier,
} from '@/lib/evidence'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'

const VERIFIED_COUNT = Object.keys(PUBCHEM_VERIFIED).length
const ACTIVE_VENDOR_COUNT = VENDORS.filter((v) => v.affiliate?.active).length
// Most recent PubChem cross-check date across the manifest.
const LAST_CHECKED = Object.values(PUBCHEM_VERIFIED)
  .map((v) => v.checkedAt)
  .sort()
  .at(-1)

// Trust-score weights, highest first — mirrors lib/vendors.ts (single source of truth).
const WEIGHT_LABELS: Record<keyof typeof TRUST_WEIGHTS, string> = {
  coaOnFile: 'Per-lot COA available to customers',
  thirdPartyTested: 'Independent third-party HPLC/MS testing',
  perBatchTesting: 'Per-batch (lot-level) testing, not one reference COA',
  reshipPolicy: 'Reship on carrier loss',
  refundPolicy: 'Published refund policy',
}
const WEIGHTS = (
  Object.entries(TRUST_WEIGHTS) as [keyof typeof TRUST_WEIGHTS, number][]
).sort((a, b) => b[1] - a[1])

export const metadata: Metadata = {
  title: 'How We Verify Peptide Data — The Standard',
  description:
    'How AmericanPeptide verifies: catalog chemistry checked against PubChem, sources ranked by transparency and never commission, every page research-grade.',
  alternates: { canonical: `${SITE}/methodology` },
  keywords: [
    'peptide verification methodology',
    'research peptide trust standard',
    'peptide COA verification',
    'how peptide vendors are ranked',
    'PubChem verified peptides',
    'research-grade peptide reference',
  ],
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title: 'The Standard — How AmericanPeptide Verifies',
    description:
      'How catalog chemistry is verified against PubChem, how sources are ranked by transparency (never commission), and why we stay research-grade.',
    url: `${SITE}/methodology`,
    type: 'article',
  },
}

const PILLARS = [
  {
    icon: <Microscope className="h-4 w-4" />,
    color: 'var(--hue-green)',
    label: 'Chemistry, cross-referenced',
    desc: `Every catalog entry's formula and molecular weight is checked against its PubChem reference record. Only confident matches carry a "verified" badge.`,
    stat: `${VERIFIED_COUNT} / ${CATALOG_COUNT} entries confirmed`,
  },
  {
    icon: <Scale className="h-4 w-4" />,
    color: 'var(--accent-indigo)',
    label: 'Sources ranked by trust',
    desc: 'Where-to-source listings are ordered by verifiable transparency signals — third-party COAs, per-batch testing, published policies — never by commission. A paid Featured partner slot can sit above that ranking; it is labeled as paid and scored like everyone else.',
    stat: 'Scores are never for sale',
  },
  {
    icon: <FlaskConical className="h-4 w-4" />,
    color: 'var(--hue-orange)',
    label: 'Research-grade, not medical',
    desc: 'This is a computational research reference for scientists and educators. Nothing here is medical advice, dosing guidance, or an offer for sale.',
    stat: 'No fabricated data, ever',
  },
]

export default function MethodologyPage() {
  const pageLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'The Standard — How AmericanPeptide Verifies',
    description:
      'The trust methodology behind AmericanPeptide.com: PubChem chemistry verification, transparency-based source ranking, and a research-grade (non-medical) stance.',
    url: `${SITE}/methodology`,
    isPartOf: { '@type': 'WebSite', name: 'AmericanPeptide.com', url: SITE },
  }

  const breadcrumbLd = breadcrumbJsonLd([{ name: 'The Standard', path: '/methodology' }])

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* ── Breadcrumb ── */}
      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link href="/" className="text-sm text-ink-subtle transition-colors hover:text-ink">
          Home
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="truncate text-sm font-medium">The Standard</span>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden border-b border-hairline px-6 py-16 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(126,224,181,0.10) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative mx-auto max-w-4xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.08] px-3.5 py-1 text-[11px] font-medium text-accent">
            <ShieldCheck className="h-3 w-3" />
            The AmericanPeptide Standard
          </div>
          <h1 className="mb-4 text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
            How we verify,
            <br />
            <span className="bg-gradient-to-r from-[var(--hue-green)] to-[var(--accent-indigo)] bg-clip-text text-transparent">
              and what we refuse to fake
            </span>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-subtle md:text-lg">
            AmericanPeptide is built as a trust layer for research peptides — not a
            storefront. Three commitments hold the whole thing together: catalog
            chemistry is cross-referenced against public records, sources are
            ranked only by verifiable transparency, and every claim stays
            research-grade. Here is exactly how each one works.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-6 py-12 md:px-10">
        {/* ── Pillars ── */}
        <section className="mb-16 grid gap-4 sm:grid-cols-3">
          {PILLARS.map((p) => (
            <div
              key={p.label}
              className="rounded-xl border border-hairline bg-fill p-5"
              style={{ borderTopColor: p.color, borderTopWidth: 2 }}
            >
              <div
                className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ backgroundColor: `color-mix(in srgb, ${p.color} 9%, transparent)`, color: p.color }}
              >
                {p.icon}
              </div>
              <p className="mb-1.5 text-sm font-semibold" style={{ color: p.color }}>
                {p.label}
              </p>
              <p className="mb-3 text-xs leading-relaxed text-ink-subtle">{p.desc}</p>
              <p className="text-[11px] font-medium text-ink-subtle">{p.stat}</p>
            </div>
          ))}
        </section>

        <div className="space-y-16">
          {/* ── 1. Chemistry verification ── */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <BadgeCheck className="h-3.5 w-3.5 text-accent" />
              Chemistry, cross-referenced against PubChem
            </h2>
            <div className="space-y-4 text-sm leading-relaxed text-ink/65">
              <p>
                A catalog is only as trustworthy as its worst entry. So rather
                than restate a molecular formula and hope it&rsquo;s right, an
                automated fact-QA pass checks each compound against its reference
                record in{' '}
                <a
                  href="https://pubchem.ncbi.nlm.nih.gov/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent hover:underline"
                >
                  PubChem
                </a>
                , the NIH&rsquo;s open chemistry database.
              </p>
              <p>
                A match only counts when it is unambiguous. A curated PubChem CID
                is authoritative; name-resolved entries additionally have to
                contain nitrogen and match the catalog molecular weight within
                tolerance. Anything short of a confident match gets no badge —
                so the on-page &ldquo;Chemistry verified&rdquo; claim stays
                honest by construction, and the compound&rsquo;s CID and check
                date are shown so you can confirm it yourself.
              </p>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <Stat value={`${VERIFIED_COUNT}`} label="Entries PubChem-confirmed" />
              <Stat value={`${CATALOG_COUNT}`} label="Total catalog entries" />
              <Stat value={LAST_CHECKED ?? '—'} label="Most recent cross-check" />
            </div>
            <Link
              href="/catalog"
              className="group mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-accent"
            >
              See the verified badges in the catalog
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </section>

          {/* ── 2. Source ranking ── */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <Scale className="h-3.5 w-3.5 text-accent-indigo" />
              Sources ranked by transparency, never commission
            </h2>
            <div className="space-y-4 text-sm leading-relaxed text-ink/65">
              <p>
                AmericanPeptide does not sell peptides. It points researchers to
                external vendors — and the ranking is the whole product. Every
                vendor earns a transparent 0&ndash;100 trust score derived{' '}
                <em>only</em> from verifiable transparency signals — weighted
                toward what actually protects a buyer. Fulfillment and recourse
                (reship on loss, a refund policy) count for more than lab
                paperwork: a published COA is by now a market-standard marketing
                signal, and per-lot matching isn&rsquo;t the fraud shield it&rsquo;s
                sold as. Independent testing still counts — it just isn&rsquo;t the
                whole of trust.
              </p>
            </div>

            <div id="evidence-dates" className="reference-panel mt-6 scroll-mt-24 space-y-3">
              <h3 className="font-serif text-xl font-semibold">How evidence dates work</h3>
              <p><strong>Record verified</strong> marks the catalog review. PubMed and ClinicalTrials.gov dates show when we retrieved those records. An overdue field needs a separate review, even when the catalog review is recent.</p>
              <p><strong>Certificate issued</strong> applies to the tested sample. We exclude lot-specific, undated and missing certificates from vendor-wide dated purity evidence. A vendor profile update cannot establish a certificate date.</p>
              <p><strong>Calculator examples</strong> illustrate the arithmetic. We withdrew claims about typical vial strengths and mixing volumes because the examples lack product-specific documentation.</p>
            </div>

            {/* Weight table */}
            <div className="mt-6 overflow-hidden rounded-xl border border-hairline">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-fill text-left text-xs text-ink-subtle">
                    <th className="px-4 py-2.5 font-medium">Transparency signal</th>
                    <th className="px-4 py-2.5 text-right font-medium">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {WEIGHTS.map(([key, weight]) => (
                    <tr key={key} className="hover:bg-fill">
                      <td className="px-4 py-2.5 text-ink/70">{WEIGHT_LABELS[key]}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-ink/80">
                        +{weight}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-fill text-ink-subtle">
                    <td className="px-4 py-2.5 text-xs font-medium uppercase tracking-wider">
                      Commission / payment
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-accent">
                      +0
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Tiers */}
            <p className="mt-8 mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              The three tiers a score files into
            </p>
            <div className="space-y-3">
              {VENDOR_TIERS.map((tier) => (
                <div
                  key={tier.id}
                  className="rounded-xl border border-hairline bg-fill p-4"
                >
                  <p className="mb-1 text-sm font-semibold text-ink/85">{tier.label}</p>
                  <p className="text-xs leading-relaxed text-ink-subtle">{tier.blurb}</p>
                </div>
              ))}
            </div>

            <p className="mt-6 text-sm leading-relaxed text-ink/65">
              Add a vendor and it self-files into the right band from its own
              signals — there is no manual ordering, and no amount of commission
              moves a score. {ACTIVE_VENDOR_COUNT} vendor
              {ACTIVE_VENDOR_COUNT === 1 ? '' : 's'} currently carry a disclosed
              affiliate relationship; each is marked, each outbound link uses{' '}
              <code className="rounded bg-fill-strong px-1 py-0.5 font-mono text-[11px] text-ink/70">
                rel=&quot;sponsored nofollow&quot;
              </code>
              , and the score is computed the same way whether we earn a
              commission or not.
            </p>

            <p className="mt-4 text-sm leading-relaxed text-ink/65">
              One kind of placement sits <em>above</em> the ranking rather than
              inside it. A vendor we work with directly can hold a{' '}
              <span className="font-medium text-ink/80">Featured partner</span>{' '}
              slot on the compounds they stock — always labeled as paid, always
              carrying its own unedited score and tier, and never eligible at all
              if its published signals put it in the bottom band. It buys
              position, not standing.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-ink/65">
              We keep that slot because the most useful diligence is the part a
              checkbox column structurally cannot hold: whether we know the
              operators by name, whether someone accountable answers when an
              order goes wrong, whether the business clears card payments — which
              means a processor underwrote it and the buyer keeps their
              chargeback rights. Those are real signals about how a company
              behaves. They simply aren&rsquo;t machine-readable, so they sit
              beside the score, in writing, instead of quietly inside it.
            </p>
            <AffiliateDisclosure className="mt-4" />
          </section>

          {/* ── Claim-tier provenance scale ── */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <Layers className="h-3.5 w-3.5 text-accent" />
              One scale under all of it: how every claim is tiered
            </h2>
            <div className="space-y-4 text-sm leading-relaxed text-ink/65">
              <p>
                The two systems above look separate — catalog chemistry checked
                against a registry, vendors ranked by transparency — but they are
                one idea applied twice: grade a claim by <em>where it came from</em>,
                not by how confident it sounds. That scale runs under the whole
                site, and it is shared with our sister reference, peptidehormone.com.
                A molecular weight confirmed against PubChem is <em>reference</em>-grade.
                An independently documented vendor backs a <em>third-party</em> purity
                claim; a vendor that only states its own numbers backs a{' '}
                <em>vendor-reported</em> one. Six tiers, strongest to weakest:
              </p>
            </div>
            <ClaimTierScale />
            <p className="mt-6 text-sm leading-relaxed text-ink-muted">
              We publish dated catalog snapshots in YYYY.MM.DD format. Each release preserves the API records
              and field definitions used that day. The <Link className="text-accent underline" href="/data">dataset archive</Link> lists
              changes and permanent links to JSON, CSV and NDJSON files so readers can check the version you cited.
            </p>
          </section>

          {/* ── 3. What we don't do ── */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <Ban className="h-3.5 w-3.5 text-ink-subtle" />
              What we refuse to do
            </h2>
            <ul className="space-y-3">
              {[
                {
                  h: 'No fabricated data',
                  b: 'Catalog, vendor, and pricing datasets ship empty rather than invented. If a trust signal isn’t published by the source, the flag stays off and the caveat goes in writing.',
                },
                {
                  h: 'Not a store',
                  b: 'We hold no inventory and process no orders. Sourcing links are external editorial references, disclosed as affiliate where applicable.',
                },
                {
                  h: 'Not medical advice',
                  b: 'Every compound page is a research and educational reference. Nothing here is diagnosis, treatment, dosing guidance, or an offer for sale.',
                },
                {
                  h: 'AI outputs are hypotheses',
                  b: 'The research agent and computational tools produce hypotheses to be independently validated — never clinical conclusions.',
                },
              ].map((item) => (
                <li
                  key={item.h}
                  className="rounded-xl border border-hairline bg-fill p-4"
                >
                  <p className="mb-1 text-sm font-semibold text-ink/85">{item.h}</p>
                  <p className="text-xs leading-relaxed text-ink-subtle">{item.b}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* ── Disclaimer ── */}
          <section className="flex gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-5">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
            <div className="text-xs leading-relaxed text-ink-subtle">
              <strong className="text-ink/60">Research reference only.</strong>{' '}
              AmericanPeptide.com is an AI-assisted computational research
              platform, not a medical device or clinical decision-support system.
              Trust scores reflect vendors&rsquo; own published claims unless
              stated otherwise and are not independent certification.
            </div>
          </section>

          {/* ── Related ── */}
          <section className="flex flex-wrap gap-3">
            {[
              { href: '/catalog', label: 'Browse the verified catalog' },
              { href: '/synthesis', label: 'How peptides are synthesized' },
              { href: '/about', label: 'About AmericanPeptide' },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-fill px-3 py-2 text-xs font-medium text-ink/70 transition-colors hover:border-accent/30 hover:text-accent"
              >
                {l.label}
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            ))}
          </section>
        </div>
      </div>
    </div>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl border border-hairline bg-fill p-4">
      <p className="text-2xl font-bold tracking-tight text-ink/90">{value}</p>
      <p className="mt-1 text-[11px] leading-tight text-ink-subtle">{label}</p>
    </div>
  )
}

/* ── The claim-level provenance scale, rendered with the live badges ── */
const CLAIM_TIER_GLOSS: Record<Tier, string> = {
  reference:
    'Deterministic lookup or computation — formula, molecular weight, a unit conversion. On this site: the PubChem cross-check.',
  clinical: 'Peer-reviewed human data, or a registered trial with posted results.',
  preclinical:
    'Peer-reviewed non-human or in-vitro data — the rodent and cell-culture work behind most research peptides.',
  third_party:
    "An independent lab's assay, methods disclosed — the per-batch COA a documented vendor publishes.",
  vendor_reported:
    "A supplier's own claim about its own product, reproduced as reported — a claimed vendor's stated purity.",
  community:
    'Aggregated user-reported signal — protocol conventions, subjective effects, dosing folklore.',
}

// How the vendor trust bands (lib/vendors.ts) land on the claim scale — the
// bridge the GHK-Cu source aggregator will formalize.
const VENDOR_TIER_TO_CLAIM: Record<VendorTier, Tier> = {
  documented: 'third_party',
  claimed: 'vendor_reported',
  unvetted: 'community',
}

function demoClaim(field: string, tier: Tier, kind: Claim['estimate_kind']): Claim {
  return {
    field,
    value: '—',
    tier,
    freshness: 'current',
    estimate_kind: kind,
    scope_note: 'Illustrative record, for rendering the scale.',
    provenance: {
      source_type: 'aggregate',
      source_name: 'illustrative',
      retrieved_at: '2026-07-20',
      schema_version: SCHEMA_VERSION,
    },
  }
}

function ClaimTierScale() {
  // A real reference-tier claim, straight from the PubChem verification manifest.
  const mwClaim = molecularWeightClaim(PUBCHEM_VERIFIED['bpc-157'])
  const floorClaims: Claim[] = [
    ...(mwClaim ? [mwClaim] : []),
    demoClaim('mechanism', 'preclinical', 'pharmacodynamic'),
    demoClaim('listed_purity', 'vendor_reported', 'purity'),
  ]

  return (
    <div className="mt-6 space-y-6 rounded-xl border border-hairline bg-fill p-6">
      {/* Legend — six provenance tiers, strongest first */}
      <ul className="space-y-3">
        {TIER_ORDER.map((tier) => (
          <li key={tier} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 sm:flex-nowrap">
            <span className="inline-flex w-16 shrink-0 items-baseline">
              <TierBadge tier={tier} />
            </span>
            <span className="w-28 shrink-0 text-sm font-semibold text-ink/85">
              {TIER_META[tier].label}
            </span>
            <span className="basis-full text-[13px] leading-6 text-ink-subtle sm:basis-0 sm:flex-1">
              {CLAIM_TIER_GLOSS[tier]}
            </span>
          </li>
        ))}
      </ul>

      {/* A real reference-tier claim from the verification manifest */}
      {mwClaim && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-hairline pt-5">
          <span className="text-[11px] uppercase tracking-wide text-ink-subtle">
            Reference tier, for real
          </span>
          <span className="text-sm font-medium text-ink/80">
            BPC-157 · {mwClaim.value} {mwClaim.unit}
          </span>
          <TierBadge claim={mwClaim} showDate />
          <a
            href={mwClaim.provenance.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-accent hover:underline"
          >
            {mwClaim.provenance.source_id}
          </a>
        </div>
      )}

      {/* Vendor bands → claim tiers, and the computed page floor */}
      <div className="flex flex-col gap-5 border-t border-hairline pt-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wide text-ink-subtle">
            Vendor bands map onto the scale
          </p>
          <ul className="space-y-1.5">
            {VENDOR_TIERS.map((v) => (
              <li key={v.id} className="flex items-center gap-2 text-[13px] text-ink/60">
                <span className="w-40 shrink-0">{v.label}</span>
                <span className="text-ink-subtle">→</span>
                <TierBadge tier={VENDOR_TIER_TO_CLAIM[v.id]} />
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wide text-ink-subtle">A sourcing page&rsquo;s floor</p>
          <EvidenceFloor claims={floorClaims} />
        </div>
      </div>

      <p className="border-t border-hairline pt-4 text-xs leading-5 text-ink-subtle">
        The floor is the weakest load-bearing claim on a page: a compound with
        PubChem-grade chemistry but only vendor-reported purity floors at{' '}
        <em>vendor-reported</em>. That reconciliation is live for GHK-Cu — see the{' '}
        <Link href="/sources/ghk-cu" className="text-accent underline underline-offset-2">
          source aggregator
        </Link>
        , where each vendor&rsquo;s purity claim wears its tier.
      </p>
    </div>
  )
}
