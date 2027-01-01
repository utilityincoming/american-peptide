import PaperTrail, { hasTrail } from '../PaperTrail'
import { certificateStatus } from '@/lib/evidence/from-vendors'
import { EDITORIAL_CREDENTIAL, EDITORIAL_LEAD, EDITORIAL_BODIES } from '@/lib/vendor-editorial'
import { shippingLabel } from '@/components/VendorDirectory'
import VendorOutbound from '@/components/VendorOutbound'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, Package } from 'lucide-react'
import ScoreEvidence from '../../us-peptides/ScoreEvidence'
import {
  certificateCaveat,
  getVendor,
  listedPeptides,
  vendorsRanked,
  trustScore,
  vendorTier,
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
  const caveat = certificateCaveat(v)
  const summary = EDITORIAL_BODIES[v.id] ?? v.blurb
  const verdictLead = `${v.name} scores ${score} of 100 on our Standard${caveat ? ` (${caveat.toLowerCase()})` : ''}. ${summary}`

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

      <div className="mx-auto max-w-5xl space-y-9 px-4 py-8 md:px-10 md:py-12">
        <header className="grid gap-6 border-b border-hairline pb-7 md:grid-cols-[1fr_15rem]">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--atlantic-tide)]">Independent review</p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">{v.name} review</h1>
            <p className="mt-4 max-w-xl leading-relaxed text-ink-muted">{summary}</p>
            <p className="mt-4 text-sm text-ink-subtle">Reviewed by {EDITORIAL_LEAD}, {EDITORIAL_CREDENTIAL}</p>
          </div>
          <div className="border-l-2 border-[var(--atlantic-tide)] pl-5">
            <p className="text-sm font-medium">Transparency score</p>
            <p className="my-2 tabular-nums"><strong className="text-5xl font-semibold">{score}</strong>/100</p>
            <p className="text-sm font-medium">{caveat || 'Certificate reviewed'}</p>
            <p className="mt-1 text-sm text-ink-muted">{tierMeta.label}</p>
            <p className="mt-3 text-sm text-ink-muted">{shippingLabel(v)}</p>
            {hasTrail(v.id) && <a href="#paper-trail" className="inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4">Follow the paper trail ↓</a>}
          </div>
        </header>
        <ScoreEvidence vendor={v} profile />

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

        <PaperTrail id={v.id} />

        {/* CTA */}
        <VendorOutbound vendor={v} />

        {/* What they carry */}
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            <Package className="h-3.5 w-3.5 text-accent" />
            Catalog matches for {v.name}
          </h2>
          {v.peptides === 'all' || !carried ? (
            <p className="text-sm leading-relaxed text-ink-subtle">
              This supplier has broad catalog coverage. A match does not confirm current stock.{' '}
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-fill px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-accent/30 hover:text-accent"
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
            { href: '/vendors#field-guide', label: 'Vendor Field Guide' },
            { href: '/methodology', label: 'How the score works — the Standard' },
            { href: '/tools/coa-decoder', label: 'Decode a COA' },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-fill px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:border-accent/30 hover:text-accent"
            >
              {l.label}
              <ArrowRight className="h-3 w-3" />
            </Link>
          ))}
        </section>

        {/* Disclaimer */}
        <section className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-5 text-xs leading-relaxed text-ink-subtle">
          <strong className="text-ink-muted">Research reference only.</strong>{' '}
          AmericanPeptide.com is not a store, a manufacturer, or a medical provider.
          Scores reflect published documentation. They do not establish product quality or manufacturing origin.
          Some links earn commission. Payment has no effect on scores or placement.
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
      >
        <span className="text-lg font-bold text-accent">{score}</span>
        <span className="text-[8px] uppercase tracking-wide text-ink-subtle">/100</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink-muted transition-colors group-hover:text-ink">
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
