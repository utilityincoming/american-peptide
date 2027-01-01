import VendorFieldGuide from './VendorFieldGuide'
import type { Metadata } from 'next'
import Link from 'next/link'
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

      <div className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">
        {vendors.length === 0 ? (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Peptide vendor reviews</h1>
            <p className="mt-5 font-semibold">Reference edition</p>
            <p className="mt-2 text-ink-muted">This research edition omits supplier listings.</p>
            <Link href="/catalog" className="mt-3 inline-flex min-h-11 items-center text-accent underline">
              Browse catalog
            </Link>
          </>
        ) : (
          <>
            <header className="mb-8 grid items-end gap-6 border-b border-hairline pb-7 lg:grid-cols-[2fr_1fr]">
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--atlantic-tide)]">
                  Independent reviews · {vendors.length} scored
                </p>
                <h1 className="text-3xl font-semibold leading-tight tracking-tight md:text-5xl">
                  Peptide vendor reviews
                </h1>
                <p className="mt-4 max-w-xl leading-relaxed text-ink-muted">
                  Find a supplier’s testing claims, certificate lookup and shipping limits.
                  Open the full review to see the sources and what we could confirm.
                </p>
                <p className="mt-4 text-sm text-ink-subtle">
                  Reviewed by {EDITORIAL_LEAD}, {EDITORIAL_CREDENTIAL} · Last reviewed {reviewed}
                </p>
              </div>
              <nav aria-label="Supplier research" className="grid justify-items-start border-l-2 border-[var(--atlantic-tide)] pl-4 text-sm text-accent underline-offset-4">
                <Link href="/us-peptides#vendor-comparison" className="inline-flex min-h-11 items-center underline">Compare evidence side by side</Link>
                <Link href="/us-peptides#scoring-standard" className="inline-flex min-h-11 items-center underline">How scoring works</Link>
                <a href="#field-guide" className="inline-flex min-h-11 items-center underline">Try the Vendor Field Guide ↓</a>
                <Link href="/tools/coa-decoder" className="inline-flex min-h-11 items-center underline">Decode a certificate of analysis</Link>
              </nav>
            </header>
            <section aria-labelledby="investigations" className="mb-10">
              <h2 id="investigations" className="mb-3 text-xl font-semibold">Source investigations</h2>
              <div className="grid gap-3 md:grid-cols-3">
                {[
                  ['biolongevity-labs', 'Which lot does 99.44% describe?'],
                  ['paramount-peptides', 'Two pages. One sample.'],
                  ['absim-peptides', 'Is that a lot number?'],
                ].map(([id, title]) => {
                  const vendor = vendors.find(v => v.id === id)
                  return vendor && (
                    <Link key={id} href={`/vendors/${id}#certificate-review`} className="border-t-2 border-[var(--atlantic-tide)] bg-fill p-4 hover:underline">
                      <span className="mb-1 block text-xs text-ink-muted">{vendor.name}</span>
                      <span className="font-medium text-accent">{title} →</span>
                    </Link>
                  )
                })}
              </div>
            </section>
            <VendorDirectory vendors={vendors} />
            <VendorFieldGuide />
            <p className="mt-8 max-w-3xl border-t border-hairline pt-5 text-sm leading-relaxed text-ink-subtle">
              Research reference only. AmericanPeptide does not sell peptides and is distinct from
              the supplier American Peptides and the former American Peptide Company. Scores describe public documentation.
              They do not establish product quality or manufacturing origin. Nothing here is medical,
              legal or purchasing advice or an offer for sale.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
