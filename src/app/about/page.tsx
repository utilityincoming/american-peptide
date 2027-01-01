import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  Beaker,
  BookOpen,
  Bot,
  FlaskConical,
  Info,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { CATALOG_COUNT } from '@/lib/peptides'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'

// Community channel. Telegram is the first live channel — a feedback loop for
// the Peptide Agent. Private group invite link.
const TELEGRAM_URL = 'https://t.me/+17FKLWux_OQyOGEx'

const title = 'About American Peptide | Sources and Editorial Review'
const description =
  'Learn how AmericanPeptide.com checks chemistry and research sources, dates its records, handles commercial relationships and accepts corrections.'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: `${SITE}/about` },
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title,
    description,
    url: `${SITE}/about`,
    type: 'website',
  },
}

const principles = [
  {
    Icon: ShieldCheck,
    title: 'Research-grade, not medical',
    body: 'Everything here is for computational research and education. We publish mechanisms, chemistry, and evidence — never dosing protocols, diagnoses, or treatment advice.',
  },
  {
    Icon: BookOpen,
    title: 'Open by default',
    body: `Browse ${CATALOG_COUNT} curated entries for free. Original catalog content is available under CC BY 4.0. Third-party sources retain their own terms.`,
  },
  {
    Icon: BadgeCheck,
    title: 'Grounded in sources',
    body: 'Agent answers and reference pages trace back to PubChem, UniProt, PubMed, and ClinicalTrials.gov. Claims carry citations; computational outputs are flagged as hypotheses.',
  },
  {
    Icon: Sparkles,
    title: 'Nothing to buy',
    body: 'The Agent, the catalog, the calculators, and the COA decoder are usable without an account. There is nothing to buy and nothing to cancel.',
  },
]

const pillars = [
  {
    Icon: Bot,
    label: 'Peptide Agent',
    body: 'A citation-backed research assistant for mechanisms, synthesis, and clinical evidence — with live grounding tools.',
    href: '/research',
  },
  {
    Icon: FlaskConical,
    label: 'Open catalog',
    body: `${CATALOG_COUNT} peptides with PubChem-enriched chemistry, sequences, identifiers, and editorial background.`,
    href: '/catalog',
  },
  {
    Icon: Beaker,
    label: 'Hands-on tools',
    body: 'Reconstitution and blend calculators, a COA decoder, a compound builder, and synthesis walkthroughs.',
    href: '/tools/reconstitution-calculator',
  },
]

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* ── Breadcrumb ── */}
      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <Info className="h-4 w-4 text-accent" />
          About
        </span>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden border-b border-hairline px-6 py-16 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(126,224,181,0.10) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative mx-auto max-w-5xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.08] px-3.5 py-1 text-[11px] font-medium text-accent">
            <ShieldCheck className="h-3 w-3" />
            Independent research reference
          </div>
          <h1 className="mb-4 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
            About{' '}
            <span className="bg-gradient-to-r from-[var(--hue-green)] via-[var(--hue-mint)] to-[var(--hue-green)] bg-clip-text text-transparent">
              American Peptide
            </span>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-subtle md:text-lg">
            AmericanPeptide.com is a U.S.-based research database. Our team brings together
            chemical identifiers, published research and clinical trial records so readers
            can check a claim against its source. We also offer AI-assisted research tools.
            This site is not the American Peptides store.{' '}
            <Link href="/american-peptides" className="text-accent underline">See which site is which</Link>.
          </p>
        </div>
      </section>

      <section className="px-6 py-12 md:px-10">
        <div className="mx-auto max-w-5xl space-y-14">
          <section id="editorial-review" aria-labelledby="editorial-title" className="scroll-mt-24">
            <h2 id="editorial-title" className="mb-5 font-serif text-3xl font-semibold">How we check and correct records</h2>
            <p className="mb-6 max-w-3xl leading-relaxed text-ink-muted">
              American Peptide publishes the catalog as a research reference. A verification date
              describes a record check. It does not imply independent clinical review. The evidence
              overview on each profile separates study design, source retrieval and US approval.
              When a correction changes a listed record, look for the date and supporting sources,
              as in the <Link href="/catalog/apitegromab#record-review" className="reference-link">apitegromab trial correction</Link>.
              Archived downloads preserve the version originally published.
            </p>
            <div className="grid gap-6 text-sm leading-relaxed text-ink-muted md:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-ink">What verification covers</h3>
                <p>
                  We compare compound identifiers and formulas with PubChem. A chemistry match
                  answers a question about identity. Claims about effects require separate
                  evidence from studies. Our <Link className="text-accent underline" href="/methodology">methodology</Link> explains
                  how we distinguish published studies, registry entries and supplier reports.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-ink">Dates and AI summaries</h3>
                <p>
                  “Record verified” marks a catalog review. PubMed and ClinicalTrials.gov
                  retrieval dates show when we fetched those sources. Check the{' '}
                  <Link className="text-accent underline" href="/methodology#evidence-dates">dates for each source</Link> and
                  read the original study before relying on an AI summary. Generated answers can contain errors.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-ink">Commercial relationships</h3>
                <p>
                  We hold no inventory and process no orders. Some outbound supplier
                  links are affiliate links, and we may earn a commission if you buy.
                  Ranking ignores commission, and we offer no paid placement. Our <Link className="text-accent underline" href="/vendors">supplier directory</Link> uses
                  the same published criteria for every entry. A listing does not establish
                  the quality of a particular batch.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-ink">Report a correction</h3>
                <p>
                  <Link className="text-accent underline" href="/about/contact">Send the team</Link> the page URL,
                  the exact statement or field, your proposed correction and a supporting source.
                  A PubChem CID, PubMed ID or trial registration number helps us find the same record.
                  For a download, include the <Link className="text-accent underline" href="/data">release version</Link>.
                </p>
              </div>
            </div>
          </section>

          {/* ── What we build (pillars) ── */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              What we build
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {pillars.map(({ Icon, label, body, href }) => (
                <Link
                  key={label}
                  href={href}
                  className="group rounded-2xl border border-hairline bg-fill p-5 transition-colors hover:border-accent/25 hover:bg-fill-strong"
                >
                  <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="mb-1.5 flex items-center gap-1 text-sm font-semibold">
                    {label}
                    <ArrowRight className="h-3.5 w-3.5 -translate-x-1 text-accent opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  </h3>
                  <p className="text-xs leading-relaxed text-ink-subtle">{body}</p>
                </Link>
              ))}
            </div>
          </div>

          {/* ── Principles ── */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Our principles
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {principles.map(({ Icon, title, body }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-hairline bg-fill p-5"
                >
                  <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="mb-1.5 text-sm font-semibold">{title}</h3>
                  <p className="text-xs leading-relaxed text-ink-subtle">{body}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Community & feedback ── */}
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Community &amp; feedback
            </h2>
            <p className="mb-4 max-w-2xl text-sm leading-relaxed text-ink-subtle">
              The Peptide Agent gets better when researchers tell us where it&apos;s
              right, where it&apos;s wrong, and what&apos;s missing. We run an open
              channel for exactly that — flag an answer, suggest a catalog
              addition, or compare notes with other researchers.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Telegram — the live channel */}
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-2xl border border-accent/20 bg-gradient-to-br from-[#7EE0B5]/[0.08] to-transparent p-6 transition-colors hover:border-accent/40"
              >
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#7EE0B5] text-[#0E1512]">
                      <Send className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">Telegram group</h3>
                        <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                          Live
                        </span>
                      </div>
                      <p className="text-xs text-ink-subtle">
                        Peptide Agent feedback · invite-only
                      </p>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-ink/60">
                    The Peptide Agent feedback loop. Drop a question the Agent got
                    wrong, a study it should know about, or a peptide we&apos;re
                    missing — corrections feed straight back into the catalog and
                    the Agent&apos;s grounding.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                  Accept invite &amp; join
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>

              {/* X — live channel */}
              <a
                href="https://x.com/USPeptide"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-2xl border border-accent/20 bg-gradient-to-br from-[#7EE0B5]/[0.08] to-transparent p-6 transition-colors hover:border-accent/40"
              >
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#7EE0B5] text-[#0E1512]">
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="h-4 w-4"
                        aria-hidden
                      >
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">X</h3>
                        <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                          Live
                        </span>
                      </div>
                      <p className="text-xs text-ink-subtle">@USPeptide</p>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-ink/60">
                    Release notes, new catalog entries, and notable peptide
                    research as we publish it.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                  Follow on X
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>
            </div>
          </div>

          {/* ── Contact (nested subsection → /about/contact) ── */}
          <div className="rounded-2xl border border-hairline bg-fill p-6 md:p-8">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <div className="mb-2 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-accent" />
                  <h2 className="text-sm font-semibold">Contact us</h2>
                </div>
                <p className="text-sm leading-relaxed text-ink-subtle">
                  Corrections, data questions, partnership and supplier
                  inquiries, or press — reach the team directly. We read
                  everything and reply to research and correction notes first.
                </p>
              </div>
              <Link
                href="/about/contact"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#7EE0B5] px-5 py-2.5 text-sm font-semibold text-[#0E1512] transition-colors hover:bg-[#A6F0CC]"
              >
                Get in touch
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* ── Research disclaimer echo ── */}
          <div className="rounded-2xl border border-amber-500/15 bg-amber-500/[0.04] px-5 py-4">
            <p className="text-xs leading-relaxed text-amber-400">
              <span className="font-semibold text-amber-400">
                Research use only:{' '}
              </span>
              AmericanPeptide.com is an AI-assisted computational research
              platform, not a medical device or clinical decision-support
              system. All outputs are computational hypotheses requiring
              independent experimental validation, and nothing here is medical
              advice or an offer for sale. American Peptide is independent and is
              not affiliated with, endorsed by, or representing the National
              Institutes of Health (NIH), the National Library of Medicine (NLM),
              the National Center for Biotechnology Information (NCBI), or any
              government agency; ClinicalTrials.gov, PubChem, PubMed, and UniProt
              are public databases we cite as sources.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
