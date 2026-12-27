import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ShieldCheck,
  Building2,
  ArrowRight,
  FlaskConical,
  AlertCircle,
  ChevronRight,
  Scale,
  Activity,
} from 'lucide-react'
import VendorDirectory from '@/components/VendorDirectory'
import {
  vendorsRanked,
  POLICY_POINTS,
  TESTING_POINTS,
  TRUST_WEIGHTS,
  VENDOR_TIERS,
} from '@/lib/vendors'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'
const PATH = '/us-peptides'
const HEADLINE = 'US-Based Suppliers, Scored on What They Publish'
const BREADCRUMB = 'US suppliers'
// 0 on the reference-only Play (TWA) build, where the count is left out.
const SUPPLIER_COUNT = vendorsRanked().length

export const metadata: Metadata = {
  title: SUPPLIER_COUNT
    ? `Where to Buy US Research Peptides — ${SUPPLIER_COUNT} Supplier${SUPPLIER_COUNT === 1 ? '' : 's'} Scored`
    : 'Where to Buy US Research Peptides',
  description:
    `${SUPPLIER_COUNT || ''} US research-peptide supplier${SUPPLIER_COUNT === 1 ? '' : 's'} scored against a public 100-point standard, on the testing evidence and buyer-protection policies they publish. No commissions, no sponsored slots.`.trim(),
  alternates: { canonical: `${SITE}${PATH}` },
  keywords: [
    'US research peptide suppliers',
    'peptide vendor reviews',
    'best US peptide source',
    'third-party COA peptides',
    'independently tested peptides',
    'top peptide companies USA',
    'where to buy research peptides USA',
    'where to buy legit peptides',
    'best quality research peptides',
  ],
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title: HEADLINE,
    description:
      'US research-peptide suppliers scored against a public 100-point standard, on the testing evidence and buyer-protection policies they publish, never on commission.',
    url: `${SITE}${PATH}`,
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The US Peptide Sourcing Standard | AmericanPeptide.com',
    description:
      'US suppliers scored on the testing evidence and buyer-protection policies they publish, never on commission.',
  },
}

// ─── The Standard ─────────────────────────────────────────────────────────────
// The scoring rubric IS the standard. Points come straight from TRUST_WEIGHTS so
// the explainer here can never drift from the score a vendor actually earns.
const STANDARD = [
  {
    key: 'reship',
    pts: TRUST_WEIGHTS.reshipPolicy,
    label: 'Reship on loss',
    body: 'A published policy for a package that arrives damaged or never arrives at all.',
    color: 'var(--hue-orange)',
  },
  {
    key: 'refund',
    pts: TRUST_WEIGHTS.refundPolicy,
    label: 'Refund policy',
    body: 'A stated money-back or returns policy you can hold them to.',
    color: 'var(--hue-pink)',
  },
  {
    key: 'independent',
    pts: TRUST_WEIGHTS.thirdPartyTested,
    label: 'Independent testing',
    body: 'HPLC and mass spec run by an outside lab (Janoshik, MZ Biolabs) — not an in-house bench grading its own homework.',
    color: 'var(--hue-sky)',
  },
  {
    key: 'coa',
    pts: TRUST_WEIGHTS.coaOnFile,
    label: 'COA on file',
    body: 'A certificate of analysis you can actually pull for the product — the paperwork, not a promise.',
    color: 'var(--hue-green)',
  },
  {
    key: 'perbatch',
    pts: TRUST_WEIGHTS.perBatchTesting,
    label: 'Per-batch, lot-matched',
    body: 'Every batch tested and the certificate matched to your specific lot — not one reference batch reused forever.',
    color: 'var(--accent-indigo)',
  },
  {
    key: 'commission',
    pts: 0,
    label: 'Commission / payment',
    body: '',
    color: 'var(--ink-subtle)',
  },
]

const WEIGHT_TOTAL = STANDARD.reduce((sum, row) => sum + row.pts, 0)

const FAQS = [
  // Sourcing & verification first — the questions researchers actually search —
  // then the meta/legal questions grouped at the end.
  {
    q: 'Are research peptides made in the USA?',
    a: 'Some suppliers say so. Shipping from the US does not show US manufacture: a vial can be filled or labeled here with peptide made elsewhere. We do not verify where any supplier makes its peptides. This page scores suppliers on the testing evidence and buyer-protection policies they publish, not on origin.',
  },
  {
    q: 'How do I verify a US peptide supplier is legitimate?',
    a: 'Ask for the certificate of analysis matched to your specific lot, not a generic sample. Check for HPLC purity (ideally ≥99%) and a mass-spec identity confirmation, and confirm the third-party lab report number (Janoshik or MZ Biolabs certificates are independently verifiable). Then look for per-batch testing and a published refund or reship policy. Our COA decoder walks through exactly what each number on a certificate means.',
  },
  {
    q: 'What makes a peptide vendor "top" or trustworthy?',
    a: 'What it publishes, not its marketing. Our 100-point standard weights reship on loss (30 points), a refund policy (25 points), independent testing (20 points), a per-lot certificate of analysis (15 points), and per-batch testing (10 points). Commission / payment weighs 0. A vendor cannot buy a better score; the only way up is more published transparency.',
  },
  {
    q: 'What is a per-batch COA and why does it matter?',
    a: 'A per-batch, lot-matched certificate of analysis tests every production batch and ties the result to the exact lot you receive. The weaker alternative is a single "golden batch" certificate produced once and reused across every future order — which tells you nothing about the vial in your hand. Per-batch testing is the line between a reference document and real, ongoing quality control.',
  },
  {
    q: 'Does AmericanPeptide sell peptides?',
    a: 'No. AmericanPeptide.com does not sell peptides or take orders. There is no commission, no placement fee, and no sponsored slot on this page, so the only thing that moves a score is what the supplier publishes.',
  },
  {
    q: 'Is it legal to buy research peptides?',
    a: 'The compounds referenced here are framed for laboratory research, not human use — several are investigational, regulated, or prohibited in sport, and legality varies by jurisdiction. This page is a research reference for evaluating suppliers, not legal advice or an offer for sale. Follow the law that applies to you.',
  },
]

export default function UsSuppliersPage() {
  const vendors = vendorsRanked() // [] on the reference-only Play (TWA) build
  const count = vendors.length

  const webPageLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    headline: HEADLINE,
    description:
      'US research-peptide suppliers scored against a public 100-point standard, on the testing evidence and buyer-protection policies they publish, never on commission.',
    url: `${SITE}${PATH}`,
    isPartOf: { '@type': 'WebSite', name: 'AmericanPeptide.com', url: SITE },
    audience: {
      '@type': 'Audience',
      audienceType: 'Researchers, Formulators, Educators',
    },
    about: { '@type': 'Thing', name: 'Research peptide sourcing and quality verification' },
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: BREADCRUMB, item: `${SITE}${PATH}` },
    ],
  }

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      {/* ── Breadcrumb ── */}
      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link href="/" className="text-sm text-ink-subtle transition-colors hover:text-ink">
          Home
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="truncate text-sm font-medium">{BREADCRUMB}</span>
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
            {count} US suppliers scored
          </div>
          <h1 className="mb-4 text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
            US-Based Suppliers,{' '}
            <span className="bg-gradient-to-r from-[var(--hue-green)] to-[var(--accent-indigo)] bg-clip-text text-transparent">
              Scored on What They Publish
            </span>
          </h1>
          <p className="mb-3 text-base font-semibold text-ink">Earned in daylight, not claimed in forums.</p>
          <p className="max-w-2xl text-base leading-relaxed text-ink-subtle md:text-lg">
            AmericanPeptide does not sell peptides. We score every US supplier we
            list against a public 100-point standard, on the testing evidence and
            buyer-protection policies they publish, never on commission.
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-subtle">
            Testing evidence counts for {TESTING_POINTS} points and policies for{' '}
            {POLICY_POINTS}. We do not verify where any supplier manufactures.
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-subtle">
            Wondering where to buy quality research peptides? Start with suppliers
            whose certificates name an independent lab and match the batch on the
            vial, then check the{' '}
            <Link href="/vendors" className="font-medium text-accent underline underline-offset-2">
              vendor reviews
            </Link>{' '}
            and{' '}
            <Link href="/tools/coa-decoder" className="font-medium text-accent underline underline-offset-2">
              decode a COA
            </Link>{' '}
            yourself. AmericanPeptide is distinct from the former American Peptide
            Company.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-6 py-12 md:px-10">
        <div className="grid gap-16 lg:grid-cols-[1fr_280px]">
          {/* ── Main column ── */}
          <div className="space-y-16">
            {/* Why domestic */}
            <section>
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Why domestic sourcing
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    icon: <Building2 className="h-4 w-4" />,
                    color: 'var(--hue-green)',
                    title: 'One jurisdiction',
                    body: 'A domestic parcel stays inside a single set of rules — no customs interception lottery, no ambiguous re-import status on the way to your bench.',
                  },
                  {
                    icon: <ShieldCheck className="h-4 w-4" />,
                    color: 'var(--accent-indigo)',
                    title: 'Accountability',
                    body: 'A US operator with a real card processor behind it means your chargeback protection rides along with the order — recourse a crypto-only overseas checkout cannot offer.',
                  },
                  {
                    icon: <Activity className="h-4 w-4" />,
                    color: 'var(--hue-sky)',
                    title: 'Faster, colder',
                    body: 'Days, not weeks in transit — which matters for material that ships lyophilized and is happiest spending less time in a mail truck.',
                  },
                ].map((c) => (
                  <div
                    key={c.title}
                    className="rounded-xl border border-hairline bg-fill p-5"
                    style={{ borderTopColor: c.color, borderTopWidth: 2 }}
                  >
                    <div
                      className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `color-mix(in srgb, ${c.color} 9%, transparent)`, color: c.color }}
                    >
                      {c.icon}
                    </div>
                    <p className="mb-1 text-sm font-semibold" style={{ color: c.color }}>
                      {c.title}
                    </p>
                    <p className="text-xs leading-relaxed text-ink-subtle">{c.body}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* The Directory */}
            <section>
              {count === 0 ? (
                <ReferenceEdition />
              ) : (
                <>
                  <VendorDirectory vendors={vendors} />
                  <p className="mt-6 flex items-start gap-2 rounded-lg border border-hairline bg-fill p-3 text-[11px] leading-relaxed text-ink-subtle">
                    <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-subtle" />
                    <span>
                      Trust flags are set only from a supplier&rsquo;s own published
                      claims, not from personal inspection. Always request and match
                      the COA for your specific lot before any use.
                    </span>
                  </p>
                </>
              )}
            </section>

            {/* The Standard — collapsible. The directory leads; the full rubric
                sits below for readers who want the scoring detail. */}
            <section>
              <details className="group rounded-xl border border-hairline bg-fill">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5">
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                      How scoring works — the 100-point standard
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-ink-subtle">
                      One transparent scale, built from the signals that actually
                      protect a researcher: {TESTING_POINTS} points for testing evidence
                      and {POLICY_POINTS} for reship and refund policies. A supplier can
                      never buy a better score.
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle transition-transform group-open:rotate-90" />
                </summary>

                <div className="border-t border-hairline p-5">
                  {/* Segmented rubric bar — widths are the point weights */}
                  <div className="mb-2 flex h-3.5 w-full overflow-hidden rounded-full border border-hairline-strong">
                    {STANDARD.map((s) => (
                      <div
                        key={s.key}
                        style={{ width: `${s.pts}%`, backgroundColor: s.color }}
                        title={`${s.label} — ${s.pts} pts`}
                      />
                    ))}
                  </div>
                  <div className="mb-6 flex justify-between text-[10px] font-medium text-ink-subtle">
                    <span>0</span>
                    <span>100 points</span>
                  </div>

                  <div className="space-y-3">
                    {STANDARD.map((s) => (
                      <div
                        key={s.key}
                        className="flex items-start gap-3 rounded-xl border border-hairline bg-surface p-4"
                      >
                        <div
                          className="mt-0.5 flex h-7 w-11 shrink-0 items-center justify-center rounded-md text-xs font-bold"
                          style={{ backgroundColor: `color-mix(in srgb, ${s.color} 10%, transparent)`, color: s.color }}
                        >
                          {s.pts}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-ink/90">{s.label}</p>
                          {s.body ? <p className="text-xs leading-relaxed text-ink-subtle">{s.body}</p> : null}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tiers */}
                  <div className="mt-6 grid gap-3 sm:grid-cols-3">
                    {VENDOR_TIERS.map((tier) => (
                      <div
                        key={tier.id}
                        className="rounded-xl border border-hairline bg-surface p-4"
                      >
                        <p className="mb-1 text-sm font-semibold text-ink/85">{tier.label}</p>
                        <p className="text-xs leading-relaxed text-ink-subtle">{tier.blurb}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href="/tools/coa-decoder"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink/70 transition-colors hover:border-accent/30 hover:text-accent"
                    >
                      Decode a COA
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                    <Link
                      href="/methodology"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink/70 transition-colors hover:border-accent/30 hover:text-accent"
                    >
                      How we build the reference
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </details>
            </section>

            {/* FAQ */}
            <section>
              <h2 className="mb-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Frequently asked questions
              </h2>
              <div className="space-y-6">
                {FAQS.map((faq) => (
                  <div
                    key={faq.q}
                    className="rounded-xl border border-hairline bg-fill p-5"
                  >
                    <p className="mb-2 text-sm font-semibold text-ink/90">{faq.q}</p>
                    <p className="text-sm leading-relaxed text-ink-subtle">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Disclaimer */}
            <section className="flex gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-5">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
              <div className="text-xs leading-relaxed text-ink-subtle">
                <strong className="text-ink/60">Research reference only.</strong>{' '}
                AmericanPeptide.com is not a store, a manufacturer, or a medical
                provider. Supplier listings are independent third parties scored
                on published transparency signals. This page does not constitute
                medical, legal, or purchasing advice, or an offer for sale of any
                compound. Compounds referenced are framed for laboratory research;
                several are not approved for human use.
              </div>
            </section>
          </div>

          {/* ── Sidebar ── */}
          <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            {/* Scoring summary */}
            <div className="rounded-xl border border-hairline bg-fill p-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                How the score works
              </p>
              <div className="space-y-2.5">
                {STANDARD.map((s) => (
                  <div key={s.key} className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="flex-1 text-xs text-ink/60">{s.label}</span>
                    <span className="text-xs font-semibold text-ink-subtle">{s.pts}</span>
                  </div>
                ))}
                <div className="mt-1 flex items-center gap-2.5 border-t border-hairline pt-2.5">
                  <span className="h-2.5 w-2.5 shrink-0" />
                  <span className="flex-1 text-xs font-semibold text-ink/70">Total</span>
                  <span className="text-xs font-bold text-accent">{WEIGHT_TOTAL}</span>
                </div>
              </div>
            </div>

            {/* Related */}
            <div className="rounded-xl border border-hairline bg-fill p-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Verify before you source
              </p>
              <div className="space-y-2">
                {[
                  {
                    href: '/tools/coa-decoder',
                    label: 'COA Decoder',
                    sub: 'What every number means',
                  },
                  {
                    href: '/synthesis',
                    label: 'How peptides are made',
                    sub: 'Synthesis, purity & QC',
                  },
                  {
                    href: '/methodology',
                    label: 'Our methodology',
                    sub: 'How this reference is built',
                  },
                  {
                    href: '/catalog',
                    label: 'Peptide catalog',
                    sub: 'Per-compound sources',
                  },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="group flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-fill-strong"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink/70 transition-colors group-hover:text-ink">
                        {link.label}
                      </p>
                      <p className="text-xs text-ink-subtle">{link.sub}</p>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 text-ink-subtle transition-colors group-hover:text-ink-subtle" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Agent CTA */}
            <div className="rounded-xl border border-hairline bg-fill p-5">
              <p className="mb-1 text-sm font-semibold text-ink/80">Ask the Peptide Agent</p>
              <p className="mb-4 text-xs leading-relaxed text-ink-subtle">
                Citation-backed answers on purity, COAs, and how to read a
                supplier&rsquo;s testing — grounded in PubChem, PubMed, and
                ClinicalTrials.gov.
              </p>
              <Link
                href="/research"
                className="flex items-center justify-center gap-2 rounded-lg border border-hairline-strong bg-fill-strong px-4 py-2.5 text-sm font-medium text-ink/70 transition-colors hover:border-ink/20 hover:text-ink"
              >
                Open Peptide Agent
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

// Reference-only fallback for the Play (TWA) build, where vendorsRanked() returns
// [] and no outbound vendor links may render. The Standard above is
// pure education and stays; only the directory swaps to this.
function ReferenceEdition() {
  return (
    <div className="rounded-xl border border-accent/20 bg-accent/[0.05] p-5">
      <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10">
        <FlaskConical className="h-4 w-4 text-accent" />
      </div>
      <p className="mb-1 text-sm font-semibold text-accent">Reference edition</p>
      <p className="mb-4 text-xs leading-relaxed text-ink-subtle">
        This edition is a research reference only — no supplier listings or
        pricing. AmericanPeptide never sells peptides; the trust-ranked directory
        is available on the web.
      </p>
      <Link
        href="/catalog"
        className="flex items-center justify-center gap-2 rounded-lg bg-[#7EE0B5] px-4 py-2.5 text-sm font-semibold text-[#0E1512] transition-opacity hover:opacity-90"
      >
        Browse catalog
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  )
}
