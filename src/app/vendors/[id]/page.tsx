import { certificateStatus } from '@/lib/evidence/from-vendors'
import { EDITORIAL_CREDENTIAL, EDITORIAL_LEAD, reviewedMonth } from '@/lib/vendor-editorial'
import { shippingLabel } from '@/components/VendorDirectory'
import VendorOutbound from '@/components/VendorOutbound'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ShieldCheck,
  Check,
  Minus,
  Info,
  ArrowRight,
  Package,
} from 'lucide-react'
import {
  certificateCaveat,
  getVendor,
  listedPeptides,
  vendorsRanked,
  trustScore,
  vendorTier,
  trustSignals,
  signalEvidence,
  hasSourcingPage,
  VENDOR_TIERS,
  type Vendor,
} from '@/lib/vendors'
import { getPeptideBySlug } from '@/lib/peptides'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'

// Only vendors in the directory resolve; anything else 404s. vendorsRanked()
// returns [] on the reference-only Play (TWA) build, so the whole /vendors/[id]
// space simply does not exist there — matching the directory's behavior.
export const dynamicParams = false

export function generateStaticParams() {
  return vendorsRanked().map((v) => ({ id: v.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const v = getVendor(id)
  if (!v) return {}
  const path = `/vendors/${v.id}`
  // The score travels to search results and share cards without its caveat, so
  // it appears there only once we have opened one of the vendor's certificates.
  const caveat = certificateCaveat(v)
  const scored = `${trustScore(v)}/100`
  const basis = 'the testing evidence and buyer-protection policies it publishes'
  const description = caveat
    ? `An independent review of ${v.name}, based on ${basis}. ${caveat}.`
    : `An independent review of ${v.name}, scored ${scored} on ${basis}.`
  return {
    // A scored title may pass the 60-character SERP budget fitTitle enforces
    // elsewhere, so profiles read alike.
    title: caveat ? `${v.name} Review` : `${v.name} Review — Trust Score ${scored}`,
    description,
    alternates: { canonical: `${SITE}${path}` },
    keywords: [
      `${v.name} review`,
      `${v.name} reviews`,
      `is ${v.name} legit`,
      `${v.name} COA`,
      `${v.name} peptides`,
      'peptide vendor review',
      'research peptide supplier',
    ],
    openGraph: {
      images: [SITE_SHARE_IMAGE],
      title: caveat ? `${v.name} Review` : `${v.name} Review — Scored ${scored} on the Standard`,
      description,
      url: `${SITE}${path}`,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${v.name} Review | AmericanPeptide.com`,
      description,
    },
  }
}

const A = 'var(--hue-green)'

export default async function VendorReviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const v = getVendor(id)
  if (!v) notFound()
  const certificate = certificateStatus(v)

  const score = trustScore(v)
  const tier = vendorTier(v)
  const tierMeta = VENDOR_TIERS.find((t) => t.id === tier)!
  const signals = trustSignals(v)
  const caveat = certificateCaveat(v)
  const reviewed = reviewedMonth(v.sourceReview?.checkedAt)

  // Data-driven verdict — composed from what the vendor actually earns, so a new
  // vendor gets an honest summary without hand-written prose. The per-vendor
  // nuance lives in v.notes, which is authored from their own published terms.
  const verdictLead = `${v.name} scores ${score} of 100 on our Standard${caveat ? ` (${caveat.toLowerCase()})` : ''}, placing it in the “${tierMeta.label}” tier. ${v.blurb}`

  // Compounds it carries: broad-catalog vendors ('all') get a framing + catalog
  // link; explicit lists render as monograph chips, sourcing pages flagged.
  const listed = listedPeptides(v)
  const carried =
    listed === 'all'
      ? null
      : listed
          .map((slug) => ({ slug, p: getPeptideBySlug(slug) }))
          .filter((x): x is { slug: string; p: NonNullable<typeof x.p> } => Boolean(x.p))

  const others = vendorsRanked().filter((o) => o.id !== v.id)

  const reviewLd = {
    '@context': 'https://schema.org',
    '@type': 'Review',
    itemReviewed: {
      '@type': 'Organization',
      name: v.name,
      url: v.url,
    },
    author: {
      '@type': 'Organization',
      name: 'AmericanPeptide.com',
      url: SITE,
    },
    // No machine-readable rating until we have opened one of its certificates.
    ...(caveat
      ? {}
      : {
          reviewRating: {
            '@type': 'Rating',
            ratingValue: score,
            bestRating: 100,
            worstRating: 0,
            alternateName: tierMeta.label,
          },
        }),
    reviewBody: verdictLead,
    url: `${SITE}/vendors/${v.id}`,
    publisher: { '@type': 'Organization', name: 'AmericanPeptide.com', url: SITE },
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Vendor reviews', item: `${SITE}/vendors` },
      { '@type': 'ListItem', position: 3, name: v.name, item: `${SITE}/vendors/${v.id}` },
    ],
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(reviewLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      {/* Breadcrumb */}
      <header className="flex flex-wrap items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link href="/" className="text-sm text-ink-subtle transition-colors hover:text-ink">
          Home
        </Link>
        <span className="text-ink-subtle">/</span>
        <Link href="/vendors" className="text-sm text-ink-subtle transition-colors hover:text-ink">
          Vendor reviews
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="truncate text-sm font-medium">{v.name}</span>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-hairline px-6 py-14 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(126,224,181,0.08) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative mx-auto grid max-w-4xl gap-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.08] px-3.5 py-1 text-[11px] font-medium text-accent">
                <ShieldCheck className="h-3 w-3" />
                Independent review
              </span>
            </div>
            <h1 className="mb-3 text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
              {v.name} review
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-ink-subtle md:text-base">
              {verdictLead}
            </p>
            <p className="mt-4 text-sm text-ink-subtle">
              {shippingLabel(v)} · <strong className="font-semibold text-ink">{score}/100</strong> · {caveat && `${caveat} · `}{tierMeta.label}
            </p>
            <p className="mt-2 text-xs text-ink-subtle">
              Reviewed by {EDITORIAL_LEAD}, {EDITORIAL_CREDENTIAL} · Last reviewed {reviewed}
            </p>
          </div>

          {/* Score badge */}
          <div className="flex shrink-0 flex-col items-center rounded-2xl border border-hairline bg-fill px-8 py-6">
            <div className="flex items-baseline gap-0.5">
              <span className="text-5xl font-bold text-accent">{score}</span>
              <span className="text-lg font-medium text-ink-subtle">/100</span>
            </div>
            <p className="mt-1 text-[11px] uppercase tracking-wider text-ink-subtle">The Standard</p>
            {caveat && <p className="mt-1 text-xs text-ink-muted">{caveat}</p>}
            <span className="mt-3 rounded-full border border-accent/25 bg-accent/[0.08] px-3 py-1 text-[11px] font-medium text-accent">
              {tierMeta.label}
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-12 px-6 py-12 md:px-10">
        {/* Verdict */}
        <section className="rounded-2xl border border-accent/15 bg-accent/[0.04] p-6">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-accent">
            The verdict
          </h2>
          <p className="text-sm leading-relaxed text-ink/70">{verdictLead}</p>
          {v.notes && (
            <p className="mt-3 flex items-start gap-2 text-[13px] leading-relaxed text-ink-subtle">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" strokeWidth={2} />
              <span>{v.notes}</span>
            </p>
          )}
        </section>

        {/* Scorecard */}
        <section>
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            How the {score}/100 breaks down{caveat && ` · ${caveat}`}
          </h2>
          <p className="mb-5 text-sm leading-relaxed text-ink-subtle">
            Every point is earned from a transparency signal {v.name} publishes —
            weighted by what actually protects a researcher. A vendor cannot buy a
            better score;{' '}
            <Link href="/methodology" className="text-accent underline underline-offset-2">
              the Standard
            </Link>{' '}
            is the same for everyone.
          </p>

          {/* Segmented bar: earned segments colored, missing ones faint */}
          <div className="mb-6 flex h-3.5 w-full overflow-hidden rounded-full border border-hairline-strong">
            {signals.map((s) => (
              <div
                key={s.key}
                style={{
                  width: `${s.pts}%`,
                  backgroundColor: s.earned ? s.color : 'transparent',
                  opacity: s.earned ? 1 : 0.12,
                  boxShadow: s.earned ? 'none' : 'inset 0 0 0 999px rgba(148,163,184,0.25)',
                }}
                title={`${s.label} — ${s.pts} pts ${s.earned ? '(earned)' : '(not published)'}`}
              />
            ))}
          </div>

          <div className="space-y-3">
            {signals.map((s) => (
              <div
                key={s.key}
                className={`flex items-start gap-3 rounded-xl border p-4 ${s.earned ? 'border-hairline bg-fill' : 'border-dashed border-hairline'}`}
              >
                <div
                  className="mt-0.5 flex h-7 w-11 shrink-0 items-center justify-center rounded-md text-xs font-bold"
                  style={{
                    backgroundColor: s.earned ? `color-mix(in srgb, ${s.color} 10%, transparent)` : 'rgba(148,163,184,0.10)',
                    color: s.earned ? s.color : 'var(--ink-subtle)',
                  }}
                >
                  {s.pts}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-ink/90">
                    {s.earned ? (
                      <Check className="h-3.5 w-3.5 text-accent" strokeWidth={2.5} />
                    ) : (
                      <Minus className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={2.5} />
                    )}
                    {s.label}
                    <span className="text-[10px] font-normal uppercase tracking-wide text-ink-subtle">
                      · {s.earned ? signalEvidence(v, s.key) : 'not published'}
                    </span>
                  </p>
                  <p className="text-xs leading-relaxed text-ink-subtle">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <p className="reference-panel mb-4">
          {v.sourceReview && (
            <span className="mb-2 block">
              <strong>Website check · <time dateTime={v.sourceReview.checkedAt}>{v.sourceReview.checkedAt}</time></strong>
              <span className="mt-1 block">{v.sourceReview.finding}</span>
            </span>
          )}
          <strong>{caveat && v.trust.coaOnFile && 'Supplier states: '}{certificate}.</strong>{' '}
          {certificate === 'Lot-specific certificate' && 'A report covers one batch. Match the lot number and issue date before interpreting its results.'}
          {certificate === 'Undated certificate' && 'The report has no verified issue date. Its recency is unknown.'}
          {certificate === 'No certificate on file' && 'We have no report on file to substantiate a purity claim.'}
          {certificate === 'Dated certificate' && <span>Issued <time dateTime={v.trust.coaDate}>{v.trust.coaDate}</time>. Results apply only to the tested sample.</span>}
          {' '}<Link href="/methodology#evidence-dates" className="text-accent underline">How evidence dates work</Link>
        </p>

        {/* CTA */}
        <VendorOutbound vendor={v} />

        {/* What they carry */}
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            <Package className="h-3.5 w-3.5 text-accent" />
            What {v.name} carries
          </h2>
          {v.peptides === 'all' || !carried ? (
            <p className="text-sm leading-relaxed text-ink-subtle">
              A broad research-peptide catalog — {v.name} stocks the mainstream
              research-peptide market rather than a short list.{' '}
              <Link href="/catalog" className="text-accent underline underline-offset-2">
                Browse the catalog
              </Link>{' '}
              to look up any compound, or see it ranked against other suppliers on{' '}
              <Link href="/us-peptides" className="text-accent underline underline-offset-2">
                the directory
              </Link>
              .
            </p>
          ) : (
            <>
              <p className="mb-3 text-sm leading-relaxed text-ink-subtle">
                {carried.length} compounds from our catalog. Compounds with a{' '}
                <span className="text-accent">·</span> have a multi-vendor sourcing
                comparison.
              </p>
              <div className="flex flex-wrap gap-2">
                {carried.map(({ slug, p }) => (
                  <Link
                    key={slug}
                    href={`/catalog/${slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-fill px-3 py-1.5 text-xs font-medium text-ink/70 transition-colors hover:border-accent/30 hover:text-accent"
                  >
                    {hasSourcingPage(slug) && <span className="text-accent">·</span>}
                    {p.name}
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Compare / other reviews */}
        {others.length > 0 && (
          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Compare with other vendors
            </h2>
            <div className="space-y-3">
              {others.map((o) => (
                <VendorRow key={o.id} v={o} />
              ))}
            </div>
            <Link
              href="/us-peptides"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              See the full scored directory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        )}

        {/* Related */}
        <section className="flex flex-wrap gap-3">
          {[
            { href: '/vendors', label: 'All vendor reviews' },
            { href: '/us-peptides', label: 'The scored directory' },
            { href: '/methodology', label: 'How the score works — the Standard' },
            { href: '/tools/coa-decoder', label: 'Decode a COA' },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-fill px-3 py-2 text-xs font-medium text-ink/70 transition-colors hover:border-accent/30 hover:text-accent"
            >
              {l.label}
              <ArrowRight className="h-3 w-3" />
            </Link>
          ))}
        </section>

        {/* Disclaimer */}
        <section className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-5 text-xs leading-relaxed text-ink-subtle">
          <strong className="text-ink/60">Research reference only.</strong>{' '}
          AmericanPeptide.com is not a store, a manufacturer, or a medical provider.
          Scores ignore commission, and there is no paid placement; the score is
          earned from published signals only. Some outbound links are affiliate
          links. Trust flags are set from the vendor&rsquo;s own published
          claims, not from personal inspection.
        </section>
      </div>
    </div>
  )
}

// A compact vendor row for the "compare with other vendors" list — score, tier,
// blurb, and a link to that vendor's own review.
function VendorRow({ v }: { v: Vendor }) {
  const score = trustScore(v)
  const tier = vendorTier(v)
  const tierMeta = VENDOR_TIERS.find((t) => t.id === tier)!
  return (
    <Link
      href={`/vendors/${v.id}`}
      className="group flex items-center gap-4 rounded-xl border border-hairline bg-fill p-4 transition-colors hover:border-accent/25 hover:bg-fill-strong"
    >
      <div
        className="flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-lg"
        style={{ backgroundColor: `color-mix(in srgb, ${A} 7%, transparent)` }}
      >
        <span className="text-lg font-bold text-accent">{score}</span>
        <span className="text-[8px] uppercase tracking-wide text-ink-subtle">/100</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink/85 transition-colors group-hover:text-ink">
          {v.name}
        </p>
        <p className="text-xs text-ink-subtle">
          {[certificateCaveat(v), tierMeta.label].filter(Boolean).join(' · ')}
        </p>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-ink-subtle transition-all group-hover:translate-x-0.5 group-hover:text-accent" />
    </Link>
  )
}
