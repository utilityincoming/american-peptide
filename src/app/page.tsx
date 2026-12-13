import { catalogEvidence, matchesEvidence } from '@/lib/catalog-evidence'
import { getCompoundRecord } from '@/lib/compound-records'
import { LISTED_PEPTIDES } from '@/lib/peptides'
import AtlanticCoast from '@/components/graphics/AtlanticCoast'
import { DESIGN_LAB, HOME_META, PEPTIDE_FORGE, RESEARCH_WORKSPACE } from '@/lib/page-meta'
import type { Metadata } from 'next'
import Link from '@/components/HoverPrefetchLink'
import { ArrowRight } from 'lucide-react'
import { STATIC_FAQS, faqPageJsonLd } from '@/lib/faqs'
import { getPopularQuestions } from '@/lib/agent-faqs'
import FaqAccordion from '@/components/FaqAccordion'
import DynamicFaqs from '@/components/DynamicFaqs'

export const metadata: Metadata = {
  title: { absolute: HOME_META.title },
  description: HOME_META.description,
  alternates: { canonical: '/' },
  // Next.js replaces these objects at the route level, so keep the card settings here.
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'AmericanPeptide.com',
    url: '/',
    ...HOME_META,
  },
  twitter: {
    card: 'summary_large_image',
    site: '@USPeptide',
    ...HOME_META,
  },
}

const listedEvidence = LISTED_PEPTIDES.map(p => catalogEvidence(getCompoundRecord(p.slug)!))
const discovery = [
  { label: 'with PubMed citations', source: 'pubmed', phase: null },
  { label: 'with registered studies', source: 'trials', phase: null },
  { label: 'with Phase 3 as the highest listed phase', source: null, phase: '3' },
].map(({ label, source, phase }) => ({
  label,
  href: source ? `/catalog?evidence=${source}` : `/catalog?phase=${phase}`,
  count: listedEvidence.filter(record => matchesEvidence(record, source, phase)).length,
}))

const tools = [
  { name: 'Clinical Trials', href: '/trials', description: 'Search ClinicalTrials.gov for peptide studies and open the official records.' },
  { name: 'Compound Search', href: '/compounds', description: 'Find structures, formulas, and molecular weights in PubChem and open the NIH record.' },
  { name: 'Peptide Catalog', href: '/catalog', description: 'Compare sequences, mechanisms, and identifiers, each linked to its evidence.' },
  { name: DESIGN_LAB.label, href: DESIGN_LAB.href, description: DESIGN_LAB.description },
  { name: RESEARCH_WORKSPACE.label, href: RESEARCH_WORKSPACE.href, description: RESEARCH_WORKSPACE.description },
  { name: PEPTIDE_FORGE.label, href: PEPTIDE_FORGE.href, description: PEPTIDE_FORGE.description },
]

// Example questions under the hero: the Peptide Agent's most-asked questions
// (only those past agent-faqs' privacy bar), topped up from this list.
const FALLBACK_EXAMPLES = [
  'Compare semaglutide and tirzepatide.',
  'How do I read a peptide certificate of analysis?',
  'Which peptides have phase 3 trials?',
]
const EXAMPLE_COUNT = 3

// Static page, re-rendered hourly so the examples follow what people ask.
export const revalidate = 3600

async function exampleQuestions(): Promise<string[]> {
  const popular = (await getPopularQuestions(EXAMPLE_COUNT)).map((q) => q.text)
  const seen = new Set<string>()
  return [...popular, ...FALLBACK_EXAMPLES]
    .filter((q) => {
      const key = q.trim().toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, EXAMPLE_COUNT)
}

const container = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8'
const textLink = 'inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline-offset-4 hover:underline'

export default async function HomePage() {
  const examples = await exampleQuestions()
  return (
    <div className="home site-shell bg-surface text-ink">
      <section aria-labelledby="home-title" className="bg-wash border-b border-hairline">
        <div className={`${container} grid gap-8 py-10 sm:py-14 lg:grid-cols-[1.35fr_1fr] lg:gap-12 lg:py-16`}>
          <div className="min-w-0">
            <p className="mb-4 text-micro text-action">Peptide Agent</p>
            <h1 id="home-title" className="max-w-3xl text-balance text-4xl font-medium leading-[1.06] tracking-tight sm:text-5xl xl:text-[3.5rem]">
              Ask a peptide question. <span className="block font-serif italic text-action">Get the sources.</span>
            </h1>
            <p className="mt-5 max-w-xl font-[family-name:var(--font-spectral)] text-lg leading-relaxed text-ink-muted md:text-xl">
              The Peptide Agent searches PubMed, PubChem, UniProt, and ClinicalTrials.gov, and cites every record it uses.
            </p>
            <form action="/research" method="get" role="search" aria-label="Ask the Peptide Agent"
              className="mt-8 flex max-w-2xl items-center gap-2 rounded-sm border border-hairline-strong bg-panel p-1.5 focus-within:border-accent">
              <label htmlFor="home-ask" className="sr-only">Your research question</label>
              <input id="home-ask" name="q" type="text" required maxLength={500} autoComplete="off"
                placeholder="Ask a question…"
                className="min-h-11 min-w-0 flex-1 bg-transparent px-4 text-base text-ink placeholder:text-ink-subtle focus:outline-none" />
              <button type="submit" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-sm bg-action px-5 text-sm font-semibold text-surface transition-opacity hover:opacity-90">
                Ask <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            </form>
            <ul aria-label="Example questions" className="mt-3 grid">
              {examples.map((q) => (
                <li key={q}>
                  <Link href={`/research?q=${encodeURIComponent(q)}`}
                    className="inline-flex min-h-9 items-center text-sm text-accent underline-offset-4 hover:underline">
                    {q}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-ink-muted">
              5 free questions a day · <Link href="/research/pass" className="font-semibold text-accent underline-offset-4 hover:underline">Research Pass</Link> for unlimited
            </p>
          </div>
          <AtlanticCoast />
        </div>
      </section>

      <div className={`${container} space-y-12 py-9 sm:space-y-16 sm:py-12`}>
        <nav aria-labelledby="home-evidence">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="home-evidence" className="font-serif text-3xl font-medium tracking-tight">Browse by evidence</h2>
            <Link href="/catalog" className={textLink}>Full catalog <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <ul className="mt-3 grid divide-y divide-hairline border-t-2 border-ink border-b border-b-hairline sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {discovery.map(({ href, label, count }) => (
              <li key={href}>
                <Link href={href} className="group flex items-center gap-3 px-2 py-3 hover:bg-wash sm:px-4 sm:py-5">
                  <span className="min-w-12 font-serif text-3xl font-semibold tabular-nums text-action">{count}</span>
                  <span className="text-sm font-medium text-ink"><span className="sr-only">catalog entries </span>{label}</span>
                  <ArrowRight aria-hidden="true" className="ml-auto size-4 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
            <p className="text-sm text-ink-muted">Counts show catalog entries with saved records. Groups overlap.</p>
            <Link href="/catalog/compare?ids=semaglutide,tirzepatide" className={textLink}>
              Compare semaglutide and tirzepatide <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </nav>

        <section aria-labelledby="home-tools">
          <div className="flex flex-wrap items-baseline justify-between gap-x-5">
            <h2 id="home-tools" className="text-3xl font-medium tracking-tight">Research tools</h2>
            <Link href="/tools" className={textLink}>All tools <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <ul className="mt-5 border-t-2 border-ink">
            {tools.map(({ name, href, description }, index) => (
              <li key={name} className="grid items-center gap-x-5 border-b border-hairline py-4 md:grid-cols-[2rem_15rem_1fr]">
                <span className="hidden font-scientific text-sm text-action md:block">{String(index + 1).padStart(2, '0')}</span>
                <Link href={href} className="group inline-flex min-h-11 items-center gap-2 font-[family-name:var(--font-spectral)] text-xl font-medium text-ink hover:text-accent">
                  {name} <ArrowRight aria-hidden="true" className="size-4 text-accent transition-transform group-hover:translate-x-0.5" />
                </Link>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-12 border-t border-hairline pt-12 lg:grid-cols-2 lg:gap-16">
          <section aria-labelledby="home-sourcing">
            <h2 id="home-sourcing" className="text-2xl font-semibold tracking-tight">The US sourcing standard</h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted">
              See how supplier listings are assessed against published lab evidence, including sequence traceability and testing.
            </p>
            <Link href="/us-peptides" className={`${textLink} mt-2`}>Explore the standard <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </section>

          <section id="faq" aria-labelledby="home-faq">
            <h2 id="home-faq" className="mb-4 text-2xl font-semibold tracking-tight">Frequently asked questions</h2>
            <FaqAccordion items={STATIC_FAQS} />
            <DynamicFaqs />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd()) }} />
          </section>
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          Research reference only, not a medical device or medical advice. Peptide Agent answers are computational
          hypotheses that require validation against the cited sources.
        </p>
      </div>
    </div>
  )
}
