import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldCheck, ArrowRight, ArrowUpRight, FlaskConical } from 'lucide-react'
import VendorDirectory from '@/components/VendorDirectory'
import { vendorsRanked } from '@/lib/vendors'
import { EDITORIAL_CREDENTIAL, EDITORIAL_LEAD, latestReviewedMonth } from '@/lib/vendor-editorial'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'
const PATH = '/vendors'

export const metadata: Metadata = {
  title: 'Peptide Vendor Reviews — Is It Legit?',
  description:
    'Independent reviews of US research-peptide vendors, scored on the evidence and policies they publish. Scores ignore commission. Some outbound links are affiliate links.',
  alternates: { canonical: `${SITE}${PATH}` },
  keywords: [
    'peptide vendor reviews',
    'research peptide supplier reviews',
    'best peptide company reviews',
    'is it legit peptide vendor',
    'how to tell if a peptide vendor is legit',
    'peptide company trust score',
  ],
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title: 'Peptide Vendor Reviews — Is It Legit?',
    description:
      'Independent reviews of US research-peptide vendors, scored on the evidence and policies they publish. Scores ignore commission. Some outbound links are affiliate links.',
    url: `${SITE}${PATH}`,
    type: 'website',
  },
}

export default function VendorsIndexPage() {
  const vendors = vendorsRanked() // [] on the reference-only Play (TWA) build
  const reviewed = latestReviewedMonth(vendors.map((v) => v.sourceReview?.checkedAt))

  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Peptide Vendor Reviews',
    url: `${SITE}${PATH}`,
    isPartOf: { '@type': 'WebSite', name: 'AmericanPeptide.com', url: SITE },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: vendors.map((v, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: `${v.name} review`,
        url: `${SITE}/vendors/${v.id}`,
      })),
    },
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Vendor reviews', item: `${SITE}${PATH}` },
    ],
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link href="/" className="text-sm text-ink-subtle transition-colors hover:text-ink">
          Home
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="truncate text-sm font-medium">Vendor reviews</span>
      </header>

      <section className="relative overflow-hidden border-b border-hairline px-6 py-16 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(126,224,181,0.10) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative mx-auto max-w-4xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.08] px-3.5 py-1 text-[11px] font-medium text-accent">
            <ShieldCheck className="h-3 w-3" />
            Independent reviews · {vendors.length} scored
          </div>
          <h1 className="mb-4 text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
            {'Peptide vendor '}
            <span className="bg-gradient-to-r from-[var(--hue-green)] to-[var(--accent-indigo)] bg-clip-text text-transparent">
              reviews
            </span>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-subtle md:text-lg">
            An independent review of each research-peptide vendor we list — scored
            on the same public 100-point standard as the rest of the site, on the
            testing evidence and buyer-protection policies they publish. Scores
            ignore commission. No paid placement. No ranking by relationship.
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-subtle">
            Checking whether a vendor is legit? Each review shows what its score
            rests on: the third-party testing, certificates and per-batch testing
            it states, and its refund and reship policies.
          </p>
          <p className="mt-3 text-xs text-ink-subtle">
            Reviewed by {EDITORIAL_LEAD}, {EDITORIAL_CREDENTIAL} · Last reviewed {reviewed}
          </p>
          <p className="mt-3 text-xs text-ink-subtle">
            Research reference only. AmericanPeptide does not sell peptides and is
            distinct from the former American Peptide Company.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-6 py-12 md:px-10">
        {vendors.length === 0 ? (
          <div className="rounded-xl border border-accent/20 bg-accent/[0.05] p-6">
            <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10">
              <FlaskConical className="h-4 w-4 text-accent" />
            </div>
            <p className="mb-1 text-sm font-semibold text-accent">Reference edition</p>
            <p className="mb-4 text-sm leading-relaxed text-ink-subtle">
              This edition is a research reference only — no vendor listings.
              AmericanPeptide never sells peptides; the scored vendor reviews are
              available on the web.
            </p>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2 rounded-lg bg-[#7EE0B5] px-4 py-2.5 text-sm font-semibold text-[#0E1512] transition-opacity hover:opacity-90"
            >
              Browse catalog
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm leading-relaxed text-ink-subtle">
              Ranked by transparency score, strongest first. Each review breaks down
              exactly how the score is earned — and what to watch for. A supplier can
              never buy a better number, or a better band.
            </p>
            <blockquote className="mb-8 border-l-2 border-accent pl-4 text-sm leading-relaxed text-ink">
              On independence. Scores ignore commission. Some outbound links are
              affiliate links, and we may earn a commission if you buy. There is
              no paid placement. Every supplier on this page was assessed the
              same way, and the score arithmetic is published so you can check it.
            </blockquote>
            <VendorDirectory vendors={vendors} />

            <div className="mt-8 flex flex-wrap gap-3">
              {[
                { href: '/us-peptides', label: 'The scored directory', icon: <ShieldCheck className="h-3.5 w-3.5" /> },
                { href: '/methodology', label: 'How the score works', icon: <ArrowUpRight className="h-3.5 w-3.5" /> },
                { href: '/tools/coa-decoder', label: 'Decode a COA', icon: <FlaskConical className="h-3.5 w-3.5" /> },
              ].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-fill px-3 py-2 text-xs font-medium text-ink/70 transition-colors hover:border-accent/30 hover:text-accent"
                >
                  {l.icon}
                  {l.label}
                </Link>
              ))}
            </div>

            <p className="mt-8 text-xs leading-relaxed text-ink-subtle">
              Research reference only. AmericanPeptide.com is not a store, a
              manufacturer, or a medical provider. This page scores independent
              third-party vendors on published transparency signals. Trust flags are
              set only from the vendor&rsquo;s own published claims, not from personal
              inspection.
              Nothing here is medical, legal, or purchasing advice, or an offer for sale.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
